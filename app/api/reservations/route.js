import { connectDB } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth";
import {
  ApiError,
  assertSameOrigin,
  getClientIp,
  ok,
  parseJson,
  parsePagination,
  parseWith,
  route,
} from "@/lib/api";
import {
  createReservationSchema,
  reservationQuerySchema,
} from "@/lib/validations/reservations";
import { createReservation, serializeReservation } from "@/lib/reservations";
import { getSettings } from "@/lib/settings";
import { createNotification, notifyOperations } from "@/lib/notify";
import { broadcast } from "@/lib/realtime";
import { enforceRateLimit } from "@/lib/rate-limit";
import { formatDateOnly, formatTime12h, todayKey } from "@/lib/utils";
import Reservation from "@/models/Reservation";

export const dynamic = "force-dynamic";

export const GET = route(async (request) => {
  const user = await requireUser();
  const { searchParams } = new URL(request.url);
  const params = await parseWith(reservationQuerySchema, Object.fromEntries(searchParams));
  const { page, limit, skip } = parsePagination(searchParams, {
    defaultLimit: 10,
    maxLimit: 50,
  });

  await connectDB();
  const filter = {};
  if (user.role === "customer") filter.customer = user.id;
  if (params.status) filter.reservationStatus = params.status;
  if (params.date) {
    filter.reservationDate = new Date(`${params.date}T00:00:00.000Z`);
  }
  if (params.from) filter.reservationDate = { $gte: new Date(`${params.from}T00:00:00.000Z`) };
  if (params.to) {
    filter.reservationDate = {
      ...(filter.reservationDate || {}),
      $lte: new Date(`${params.to}T23:59:59.999Z`),
    };
  }
  if (params.upcoming === "true") {
    filter.reservationDate = { $gte: new Date(`${todayKey()}T00:00:00.000Z`) };
    filter.reservationStatus = { $in: ["pending", "confirmed"] };
  }

  const [reservations, total] = await Promise.all([
    Reservation.find(filter)
      .sort({ reservationDate: -1, startTime: -1 })
      .skip(skip)
      .limit(limit)
      .populate("customer", "fullName email phone")
      .populate("table", "tableNumber capacity section")
      .lean(),
    Reservation.countDocuments(filter),
  ]);

  return ok({
    reservations: reservations.map((reservation) => serializeReservation(reservation)),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
});

export const POST = route(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser(["customer"]);
  enforceRateLimit(`reservation:${user.id}`, {
    limit: 6,
    windowMs: 60 * 60 * 1000,
  });

  const body = await parseJson(request);
  const data = await parseWith(createReservationSchema, body);

  const settings = await getSettings();
  const { reservation, table } = await createReservation({
    customer: user,
    payload: data,
    settings,
  });

  const guestName = user.fullName;
  const when = `${formatDateOnly(reservation.reservationDate)} at ${formatTime12h(
    reservation.startTime
  )}`;

  await createNotification({
    recipient: user.id,
    title: "Reservation requested",
    message: `We received your request for ${data.guestCount} guests on ${when}. Our team will confirm it shortly.`,
    type: "reservation",
    link: "/customer/reservations",
    email: true,
    emailSubject: `Reservation request ${reservation.reservationNumber}`,
    emailRows: [
      { label: "Reference", value: reservation.reservationNumber },
      { label: "Date", value: formatDateOnly(reservation.reservationDate) },
      { label: "Time", value: formatTime12h(reservation.startTime) },
      { label: "Guests", value: String(data.guestCount) },
      { label: "Table", value: `Table ${table.tableNumber}` },
    ],
  });

  await notifyOperations({
    title: "New reservation request",
    message: `${guestName} · ${data.guestCount} guests · ${when} · Table ${table.tableNumber}`,
    link: "/admin/reservations",
    excludeUserId: user.id,
  });

  broadcast("ops", "reservation:new", {
    id: String(reservation._id),
    reservationNumber: reservation.reservationNumber,
  });

  return ok(
    {
      reservation: serializeReservation(
        { ...reservation.toObject(), table },
        { customerName: guestName }
      ),
    },
    201
  );
});
