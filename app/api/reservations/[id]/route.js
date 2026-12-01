import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth";
import {
  ApiError,
  assertSameOrigin,
  ok,
  parseJson,
  parseWith,
  route,
} from "@/lib/api";
import { updateReservationSchema } from "@/lib/validations/reservations";
import {
  assertReservationTransition,
  canGuestCancel,
  canGuestModify,
  releaseReservationSlots,
  rescheduleReservation,
  serializeReservation,
} from "@/lib/reservations";
import { getSettings } from "@/lib/settings";
import { createNotification } from "@/lib/notify";
import { broadcast } from "@/lib/realtime";
import { formatDateOnly, formatTime12h } from "@/lib/utils";
import Reservation from "@/models/Reservation";

export const dynamic = "force-dynamic";

async function loadReservation(id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, "Reservation not found.");
  await connectDB();
  const reservation = await Reservation.findById(id);
  if (!reservation) throw new ApiError(404, "Reservation not found.");
  return reservation;
}

async function reload(id) {
  const doc = await Reservation.findById(id)
    .populate("customer", "fullName email phone")
    .populate("table", "tableNumber capacity section")
    .lean();
  return serializeReservation(doc);
}

const STATUS_NOTIFICATIONS = {
  confirmed: {
    title: "Reservation confirmed",
    message: (reservation) =>
      `Your table for ${reservation.guestCount} on ${formatDateOnly(
        reservation.reservationDate
      )} at ${formatTime12h(reservation.startTime)} is confirmed. We look forward to hosting you.`,
    email: true,
  },
  rejected: {
    title: "Reservation request declined",
    message: (reservation) =>
      `We are unable to host your requested booking on ${formatDateOnly(
        reservation.reservationDate
      )} at ${formatTime12h(reservation.startTime)}. Please try another time or call us.`,
    email: true,
  },
  cancelled: {
    title: "Reservation cancelled",
    message: (reservation) =>
      `Reservation ${reservation.reservationNumber} for ${formatDateOnly(
        reservation.reservationDate
      )} has been cancelled.`,
    email: true,
  },
  completed: {
    title: "Thank you for dining with us",
    message: () => "We hope you enjoyed your evening. Your table is now closed in our system.",
    email: false,
  },
  "no-show": {
    title: "Reservation marked as no-show",
    message: (reservation) =>
      `Reservation ${reservation.reservationNumber} was marked as a no-show. Please call us if this was a mistake.`,
    email: false,
  },
};

async function notifyStatusChange(reservation, nextStatus, note) {
  const template = STATUS_NOTIFICATIONS[nextStatus];
  if (!template) return;
  const customerId = String(reservation.customer?._id || reservation.customer);
  await createNotification({
    recipient: customerId,
    title: template.title,
    message: template.message(reservation),
    type: "reservation",
    link: "/customer/reservations",
    email: template.email,
    emailSubject: `${template.title} · ${reservation.reservationNumber}`,
    emailRows: [
      { label: "Reference", value: reservation.reservationNumber },
      { label: "Date", value: formatDateOnly(reservation.reservationDate) },
      { label: "Time", value: formatTime12h(reservation.startTime) },
      { label: "Guests", value: String(reservation.guestCount) },
      ...(note ? [{ label: "Note", value: note }] : []),
    ],
  });
}

export const GET = route(async (request, context) => {
  const user = await requireUser();
  const { id } = await context.params;
  await loadReservation(id);
  const reservation = await reload(id);

  if (user.role === "customer" && reservation.customer?.id !== user.id) {
    throw new ApiError(403, "You can only view your own reservations.");
  }

  return ok({ reservation });
});

export const PATCH = route(async (request, context) => {
  assertSameOrigin(request);
  const user = await requireUser();
  const { id } = await context.params;
  const reservation = await loadReservation(id);

  const body = await parseJson(request);
  const data = await parseWith(updateReservationSchema, body);

  const ownerId = String(reservation.customer);
  const isOwner = ownerId === user.id;

  if (user.role === "customer" && !isOwner) {
    throw new ApiError(403, "You can only manage your own reservations.");
  }
  if (user.role === "staff") {
    throw new ApiError(
      403,
      "Staff can view reservations and update table status, but cannot change bookings."
    );
  }

  const settings = await getSettings();
  const action = data.action;
  const hasBookingChanges = ["reservationDate", "startTime", "guestCount", "table"].some(
    (field) => data[field] !== undefined
  );
  const wantsModification = action === "modify" || (!action && hasBookingChanges);

  // Guest-side modifications and cancellations are limited by restaurant policy.
  if (user.role === "customer") {
    if (action === "cancel" || action === undefined) {
      if (!canGuestCancel(reservation, settings)) {
        throw new ApiError(
          422,
          `Bookings can only be cancelled at least ${settings.cancellationWindowHours} hours ahead. Please call us.`
        );
      }
    } else if (action === "modify") {
      if (!canGuestModify(reservation, settings)) {
        throw new ApiError(
          422,
          `Bookings can only be changed at least ${settings.minAdvanceHours} hours ahead. Please call us.`
        );
      }
    } else {
      throw new ApiError(403, "Only the restaurant team can approve or reject bookings.");
    }
  }

  // A guest cancelling their own booking is a terminal transition they are allowed
  // to perform; the approval actions below stay administrator-only.
  if (user.role === "customer" && action === "cancel") {
    reservation.reservationStatus = "cancelled";
    reservation.statusHistory.push({
      status: "cancelled",
      by: user.id,
      note: data.note || "Cancelled by the guest",
    });
    await reservation.save();
    await releaseReservationSlots(reservation._id);
    await notifyStatusChange(reservation, "cancelled", data.note);
    broadcast("ops", "reservation:status", {
      id: String(reservation._id),
      reservationStatus: "cancelled",
    });
    broadcast(`user:${ownerId}`, "reservation:status", {
      id: String(reservation._id),
      reservationStatus: "cancelled",
    });

    return ok({ reservation: await reload(id) });
  }

  if (wantsModification && action !== "cancel") {
    if (!["pending", "confirmed"].includes(reservation.reservationStatus)) {
      throw new ApiError(422, "Only active bookings can be changed.");
    }
    const updated = await rescheduleReservation({
      reservation,
      changes: {
        reservationDate: data.reservationDate,
        startTime: data.startTime,
        guestCount: data.guestCount,
        table: data.table,
        contactPhone: data.contactPhone,
        specialRequests: data.specialRequests,
      },
      settings,
    });

    broadcast("ops", "reservation:updated", { id: String(reservation._id) });
    await notifyStatusChange(
      { ...updated.reservation.toObject(), table: updated.table },
      updated.reservation.reservationStatus,
      "Booking details updated"
    );

    return ok({ reservation: await reload(id) });
  }

  const nextStatus =
    action === "approve"
      ? "confirmed"
      : action === "reject"
        ? "rejected"
        : action === "cancel"
          ? "cancelled"
          : action === "complete"
            ? "completed"
            : action === "no-show"
              ? "no-show"
              : null;

  if (!nextStatus) {
    throw new ApiError(422, "Choose an action or provide the booking changes.");
  }

  if (user.role !== "admin") {
    throw new ApiError(403, "Only the restaurant team can approve or reject bookings.");
  }

  assertReservationTransition(reservation.reservationStatus, nextStatus);

  reservation.reservationStatus = nextStatus;
  reservation.statusHistory.push({
    status: nextStatus,
    by: user.id,
    note: data.note || "",
  });
  await reservation.save();

  if (["cancelled", "rejected"].includes(nextStatus)) {
    await releaseReservationSlots(reservation._id);
  }

  await notifyStatusChange(reservation, nextStatus, data.note);
  broadcast("ops", "reservation:status", {
    id: String(reservation._id),
    reservationStatus: nextStatus,
  });

  return ok({ reservation: await reload(id) });
});

export const DELETE = route(async (request, context) => {
  assertSameOrigin(request);
  const user = await requireUser();
  const { id } = await context.params;
  const reservation = await loadReservation(id);

  const ownerId = String(reservation.customer);
  if (user.role === "customer" && ownerId !== user.id) {
    throw new ApiError(403, "You can only cancel your own reservation.");
  }

  const settings = await getSettings();
  if (user.role === "customer" && !canGuestCancel(reservation, settings)) {
    throw new ApiError(
      422,
      `Bookings can only be cancelled at least ${settings.cancellationWindowHours} hours ahead. Please call us.`
    );
  }

  if (["cancelled", "rejected", "completed", "no-show"].includes(reservation.reservationStatus)) {
    throw new ApiError(422, "This reservation is already closed.");
  }

  reservation.reservationStatus = "cancelled";
  reservation.statusHistory.push({ status: "cancelled", by: user.id, note: "Cancelled" });
  await reservation.save();
  await releaseReservationSlots(reservation._id);
  await notifyStatusChange(reservation, "cancelled");
  broadcast("ops", "reservation:status", {
    id: String(reservation._id),
    reservationStatus: "cancelled",
  });

  return ok({ cancelled: true, reservation: await reload(id) });
});
