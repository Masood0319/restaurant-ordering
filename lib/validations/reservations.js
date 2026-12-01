import { z } from "zod";
import { objectIdSchema } from "./menu.js";
import { phoneSchema } from "./auth.js";

export const dateKeySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid date.");

export const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Choose a valid time.");

export const createReservationSchema = z.object({
  reservationDate: dateKeySchema,
  startTime: timeSchema,
  guestCount: z.coerce
    .number({ invalid_type_error: "Enter the number of guests." })
    .int()
    .min(1, "At least one guest is required.")
    .max(40, "For parties larger than 40, please call us."),
  table: objectIdSchema,
  contactPhone: phoneSchema,
  specialRequests: z.string().trim().max(500).optional().default(""),
});

export const updateReservationSchema = z.object({
  action: z.enum(["approve", "reject", "cancel", "complete", "no-show", "modify"]).optional(),
  reservationDate: dateKeySchema.optional(),
  startTime: timeSchema.optional(),
  guestCount: z.coerce.number().int().min(1).max(40).optional(),
  table: objectIdSchema.optional(),
  contactPhone: phoneSchema.optional(),
  specialRequests: z.string().trim().max(500).optional(),
  note: z.string().trim().max(240).optional().default(""),
});

export const availabilityQuerySchema = z.object({
  date: dateKeySchema,
  time: timeSchema.optional(),
  guests: z.coerce.number().int().min(1).max(40),
});

export const reservationQuerySchema = z.object({
  status: z
    .enum(["pending", "confirmed", "rejected", "cancelled", "completed", "no-show"])
    .optional(),
  date: dateKeySchema.optional(),
  from: dateKeySchema.optional(),
  to: dateKeySchema.optional(),
  upcoming: z.enum(["true", "false"]).optional(),
});
