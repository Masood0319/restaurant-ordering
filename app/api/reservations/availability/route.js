import {
  getClientIp,
  ok,
  parseWith,
  route,
} from "@/lib/api";
import { availabilityQuerySchema } from "@/lib/validations/reservations";
import { getAvailability } from "@/lib/reservations";
import { getSettings } from "@/lib/settings";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export const GET = route(async (request) => {
  const { searchParams } = new URL(request.url);
  const params = await parseWith(availabilityQuerySchema, Object.fromEntries(searchParams));

  enforceRateLimit(`availability:${getClientIp(request)}`, {
    limit: 90,
    windowMs: 60 * 1000,
  });

  const settings = await getSettings();
  const availability = await getAvailability({
    dateKey: params.date,
    guests: params.guests,
    settings,
  });

  const tables = params.time
    ? availability.tables.map((table) => ({
        ...table,
        available: table.availableSlots.includes(params.time),
      }))
    : availability.tables;

  return ok({
    ...availability,
    tables,
    policy: {
      durationMinutes: settings.reservationDurationMinutes,
      bufferMinutes: settings.reservationBufferMinutes,
      minAdvanceHours: settings.minAdvanceHours,
      maxAdvanceDays: settings.maxAdvanceDays,
      maxGuests: settings.maxGuestsPerReservation,
      cancellationWindowHours: settings.cancellationWindowHours,
      timezone: process.env.RESTAURANT_TIMEZONE || "America/Los_Angeles",
    },
  });
});
