import { ApiError } from "./api.js";
import { connectDB } from "./mongodb.js";
import RestaurantTable from "../models/RestaurantTable.js";
import Reservation from "../models/Reservation.js";
import ReservationSlot from "../models/ReservationSlot.js";
import {
  WEEKDAY_NAMES,
  formatTime12h,
  fromDateKey,
  minutesToTime,
  timeToMinutes,
  toDateKey,
} from "./utils.js";
import { generateReference } from "./codes.js";

export const SLOT_MINUTES = 30;
export const RESTAURANT_TIMEZONE = process.env.RESTAURANT_TIMEZONE || "America/Los_Angeles";

export function restaurantNow() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: RESTAURANT_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const pick = (type) => parts.find((part) => part.type === type)?.value;
  return {
    dateKey: `${pick("year")}-${pick("month")}-${pick("day")}`,
    minutes: Number(pick("hour")) * 60 + Number(pick("minute")),
  };
}

export function dayHoursFor(settings, date) {
  const weekday = date.getUTCDay();
  return (
    settings.openingHours.find((entry) => Number(entry.day) === weekday) || {
      day: weekday,
      open: "11:30",
      close: "22:00",
      closed: true,
    }
  );
}

export function buildSlotTimes(startTime, durationMinutes, bufferMinutes) {
  const start = timeToMinutes(startTime);
  const total = Number(durationMinutes) + Number(bufferMinutes || 0);
  const slots = [];
  for (let offset = 0; offset < total; offset += SLOT_MINUTES) {
    slots.push(minutesToTime(start + offset));
  }
  return slots;
}

/** Candidate start times for a date (respecting duration and closing time). */
export function slotStartTimes(settings, date) {
  const hours = dayHoursFor(settings, date);
  if (hours.closed) return [];
  const open = timeToMinutes(hours.open);
  const close = timeToMinutes(hours.close);
  const duration = Number(settings.reservationDurationMinutes);
  const times = [];
  for (let minute = open; minute + duration <= close; minute += SLOT_MINUTES) {
    times.push(minutesToTime(minute));
  }
  return times;
}

export function hoursUntilStart({ dateKey, startTime }, now = restaurantNow()) {
  const dayDiff =
    (fromDateKey(dateKey).getTime() - fromDateKey(now.dateKey).getTime()) / 86400000;
  return dayDiff * 24 + (timeToMinutes(startTime) - now.minutes) / 60;
}

export function assertReservationWindow({ dateKey, startTime, settings, guestCount }) {
  const date = fromDateKey(dateKey);
  if (!date) throw new ApiError(422, "Choose a valid reservation date.");

  const hours = dayHoursFor(settings, date);
  if (hours.closed) {
    throw new ApiError(
      422,
      `We are closed on ${WEEKDAY_NAMES[date.getUTCDay()]}. Please choose another day.`
    );
  }

  if (Number(guestCount) > Number(settings.maxGuestsPerReservation)) {
    throw new ApiError(
      422,
      `Online bookings are limited to ${settings.maxGuestsPerReservation} guests. Please call us for larger parties.`
    );
  }

  const start = timeToMinutes(startTime);
  if (Number.isNaN(start)) throw new ApiError(422, "Choose a valid start time.");
  if (start % SLOT_MINUTES !== 0) {
    throw new ApiError(422, "Reservations start on the hour or the half hour.");
  }

  const duration = Number(settings.reservationDurationMinutes);
  const open = timeToMinutes(hours.open);
  const close = timeToMinutes(hours.close);

  if (start < open || start + duration > close) {
    throw new ApiError(
      422,
      `Reservations run between ${formatTime12h(hours.open)} and ${formatTime12h(
        hours.close
      )} and must finish by closing time.`
    );
  }

  const now = restaurantNow();
  if (dateKey < now.dateKey) {
    throw new ApiError(422, "Reservations cannot be made for a past date.");
  }

  const daysAhead = Math.round(
    (fromDateKey(dateKey).getTime() - fromDateKey(now.dateKey).getTime()) / 86400000
  );
  if (daysAhead > Number(settings.maxAdvanceDays)) {
    throw new ApiError(
      422,
      `Bookings open up to ${settings.maxAdvanceDays} days in advance.`
    );
  }

  if (
    dateKey === now.dateKey &&
    start < now.minutes + Number(settings.minAdvanceHours) * 60
  ) {
    throw new ApiError(
      422,
      `Same-day reservations need at least ${settings.minAdvanceHours} hours notice.`
    );
  }

  return { date, hours, endTime: minutesToTime(start + duration) };
}

/**
 * Available start times and tables for a given date and party size.
 * Occupied slots are read from the ReservationSlot collection.
 */
export async function getAvailability({ dateKey, guests, settings }) {
  await connectDB();

  const date = fromDateKey(dateKey);
  if (!date) throw new ApiError(422, "Choose a valid reservation date.");
  const hours = dayHoursFor(settings, date);

  if (hours.closed) {
    return { date: dateKey, closed: true, hours, slotTimes: [], tables: [] };
  }

  const now = restaurantNow();
  const daysAhead = Math.round(
    (date.getTime() - fromDateKey(now.dateKey).getTime()) / 86400000
  );
  const withinWindow =
    daysAhead >= 0 && daysAhead <= Number(settings.maxAdvanceDays);

  const allTimes = slotStartTimes(settings, date).filter((time) => {
    if (!withinWindow) return false;
    if (dateKey === now.dateKey) {
      return timeToMinutes(time) >= now.minutes + Number(settings.minAdvanceHours) * 60;
    }
    return true;
  });

  const tables = await RestaurantTable.find({
    isActive: true,
    capacity: { $gte: Number(guests) },
  })
    .sort({ capacity: 1, tableNumber: 1 })
    .lean();

  if (!tables.length) {
    return { date: dateKey, closed: false, hours, slotTimes: [], tables: [] };
  }

  const heldSlots = await ReservationSlot.find({
    table: { $in: tables.map((table) => table._id) },
    date,
  })
    .select("table time")
    .lean();

  const occupied = new Set(heldSlots.map((slot) => `${slot.table}|${slot.time}`));
  const slotCount = Math.max(
    1,
    Math.ceil(
      (Number(settings.reservationDurationMinutes) +
        Number(settings.reservationBufferMinutes || 0)) /
        SLOT_MINUTES
    )
  );

  const tableAvailability = tables.map((table) => {
    const availableSlots = allTimes.filter((time) => {
      const start = timeToMinutes(time);
      for (let index = 0; index < slotCount; index += 1) {
        const slotTime = minutesToTime(start + index * SLOT_MINUTES);
        if (occupied.has(`${table._id}|${slotTime}`)) return false;
      }
      return true;
    });

    return {
      id: String(table._id),
      tableNumber: table.tableNumber,
      capacity: table.capacity,
      section: table.section,
      description: table.description || "",
      status: table.status,
      availableSlots,
    };
  });

  const slotTimes = allTimes.filter((time) =>
    tableAvailability.some((table) => table.availableSlots.includes(time))
  );

  return { date: dateKey, closed: false, hours, slotTimes, tables: tableAvailability };
}

async function heldTimesFor({ tableId, date, startTime, settings, excludeReservationId }) {
  const slots = buildSlotTimes(
    startTime,
    settings.reservationDurationMinutes,
    settings.reservationBufferMinutes
  );
  const query = { table: tableId, date, time: { $in: slots } };
  if (excludeReservationId) query.reservation = { $ne: excludeReservationId };
  const conflicts = await ReservationSlot.find(query).select("time").lean();
  return { slots, conflicts };
}

export async function createReservation({ customer, payload, settings }) {
  await connectDB();

  const { date, endTime } = assertReservationWindow({
    dateKey: payload.reservationDate,
    startTime: payload.startTime,
    settings,
    guestCount: payload.guestCount,
  });

  const table = await RestaurantTable.findOne({
    _id: payload.table,
    isActive: true,
  }).lean();

  if (!table) throw new ApiError(404, "That table is no longer available.");
  if (Number(table.capacity) < Number(payload.guestCount)) {
    throw new ApiError(
      422,
      `Table ${table.tableNumber} seats up to ${table.capacity} guests.`
    );
  }

  const { slots, conflicts } = await heldTimesFor({
    tableId: table._id,
    date,
    startTime: payload.startTime,
    settings,
  });

  if (conflicts.length) {
    throw new ApiError(
      409,
      `Table ${table.tableNumber} was just taken for part of that window. Please pick another table or time.`
    );
  }

  const reservation = await Reservation.create({
    reservationNumber: generateReference("RES"),
    customer: customer.id,
    table: table._id,
    reservationDate: date,
    startTime: payload.startTime,
    endTime,
    guestCount: payload.guestCount,
    contactPhone: payload.contactPhone,
    specialRequests: payload.specialRequests || "",
    reservationStatus: "pending",
    statusHistory: [{ status: "pending", by: customer.id, note: "Request submitted online" }],
  });

  try {
    await ReservationSlot.insertMany(
      slots.map((time) => ({
        table: table._id,
        date,
        time,
        reservation: reservation._id,
      })),
      { ordered: false }
    );
  } catch (error) {
    await Reservation.deleteOne({ _id: reservation._id });
    if (error?.code === 11000) {
      throw new ApiError(
        409,
        "Those seats were booked moments ago. Please choose another table or time."
      );
    }
    throw error;
  }

  return { reservation, table };
}

export async function releaseReservationSlots(reservationId) {
  await ReservationSlot.deleteMany({ reservation: reservationId });
}

export async function rescheduleReservation({ reservation, changes, settings }) {
  await connectDB();

  const target = {
    reservationDate: changes.reservationDate || toDateKey(reservation.reservationDate),
    startTime: changes.startTime || reservation.startTime,
    guestCount: Number(changes.guestCount ?? reservation.guestCount),
    table: changes.table || String(reservation.table),
  };

  const { date, endTime } = assertReservationWindow({
    dateKey: target.reservationDate,
    startTime: target.startTime,
    settings,
    guestCount: target.guestCount,
  });

  const table = await RestaurantTable.findOne({
    _id: target.table,
    isActive: true,
  }).lean();
  if (!table) throw new ApiError(404, "That table is not available.");
  if (Number(table.capacity) < target.guestCount) {
    throw new ApiError(422, `Table ${table.tableNumber} seats up to ${table.capacity} guests.`);
  }

  const { slots, conflicts } = await heldTimesFor({
    tableId: table._id,
    date,
    startTime: target.startTime,
    settings,
    excludeReservationId: reservation._id,
  });

  if (conflicts.length) {
    throw new ApiError(409, "That table is already booked for the requested window.");
  }

  // Swap seat holds: release the old window, then claim the new one.
  const previous = {
    table: reservation.table,
    date: reservation.reservationDate,
    startTime: reservation.startTime,
    endTime: reservation.endTime,
  };
  const previousSlots = buildSlotTimes(
    previous.startTime,
    settings.reservationDurationMinutes,
    settings.reservationBufferMinutes
  );

  await ReservationSlot.deleteMany({ reservation: reservation._id });

  try {
    await ReservationSlot.insertMany(
      slots.map((time) => ({
        table: table._id,
        date,
        time,
        reservation: reservation._id,
      })),
      { ordered: false }
    );
  } catch (error) {
    // Re-claim the original window so the booking never becomes unheld.
    try {
      await ReservationSlot.insertMany(
        previousSlots.map((time) => ({
          table: previous.table,
          date: previous.date,
          time,
          reservation: reservation._id,
        })),
        { ordered: false }
      );
    } catch {
      // A concurrent write took the original slot; leave it released.
    }
    if (error?.code === 11000) {
      throw new ApiError(409, "Those seats were just booked. Please choose another option.");
    }
    throw error;
  }

  reservation.table = table._id;
  reservation.reservationDate = date;
  reservation.startTime = target.startTime;
  reservation.endTime = endTime;
  reservation.guestCount = target.guestCount;
  if (changes.contactPhone) reservation.contactPhone = changes.contactPhone;
  if (changes.specialRequests !== undefined) {
    reservation.specialRequests = changes.specialRequests;
  }
  reservation.statusHistory.push({
    status: reservation.reservationStatus,
    note: "Guest updated the booking",
  });
  await reservation.save();

  return { reservation, table };
}

const ALLOWED_TRANSITIONS = {
  pending: ["confirmed", "rejected", "cancelled"],
  confirmed: ["completed", "no-show", "cancelled"],
  rejected: [],
  cancelled: [],
  completed: [],
  "no-show": [],
};

export function assertReservationTransition(current, next) {
  if (current === next) return;
  const allowed = ALLOWED_TRANSITIONS[current] || [];
  if (!allowed.includes(next)) {
    throw new ApiError(
      422,
      `A ${current.replace("-", " ")} reservation cannot be marked as ${next.replace("-", " ")}.`
    );
  }
}

export function canGuestCancel(reservation, settings) {
  if (!["pending", "confirmed"].includes(reservation.reservationStatus)) return false;
  return (
    hoursUntilStart({
      dateKey: toDateKey(reservation.reservationDate),
      startTime: reservation.startTime,
    }) >= Number(settings.cancellationWindowHours || 0)
  );
}

export function canGuestModify(reservation, settings) {
  if (!["pending", "confirmed"].includes(reservation.reservationStatus)) return false;
  return (
    hoursUntilStart({
      dateKey: toDateKey(reservation.reservationDate),
      startTime: reservation.startTime,
    }) >= Number(settings.minAdvanceHours || 0)
  );
}

export function serializeReservation(reservation, extra = {}) {
  const table = reservation.table && reservation.table.tableNumber !== undefined
    ? reservation.table
    : null;

  return {
    id: String(reservation._id || reservation.id),
    reservationNumber: reservation.reservationNumber,
    customer: reservation.customer
      ? {
          id: String(reservation.customer._id || reservation.customer),
          fullName: reservation.customer.fullName || extra.customerName || "",
          email: reservation.customer.email || "",
          phone: reservation.customer.phone || "",
        }
      : null,
    table: table
      ? {
          id: String(table._id),
          tableNumber: table.tableNumber,
          capacity: table.capacity,
          section: table.section,
        }
      : null,
    reservationDate: toDateKey(reservation.reservationDate),
    startTime: reservation.startTime,
    endTime: reservation.endTime,
    guestCount: reservation.guestCount,
    contactPhone: reservation.contactPhone,
    specialRequests: reservation.specialRequests || "",
    reservationStatus: reservation.reservationStatus,
    statusHistory: (reservation.statusHistory || []).map((entry) => ({
      status: entry.status,
      at: entry.at,
      note: entry.note || "",
    })),
    createdAt: reservation.createdAt,
  };
}
