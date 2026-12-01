import { z } from "zod";

export const tableSchema = z.object({
  tableNumber: z.string().trim().min(1, "Table number is required.").max(20),
  capacity: z.coerce
    .number({ invalid_type_error: "Enter seating capacity." })
    .int()
    .min(1, "Capacity must be at least 1.")
    .max(40, "Maximum capacity is 40."),
  section: z.string().trim().min(1, "Section is required.").max(60).default("Main Dining"),
  status: z.enum(["available", "reserved", "occupied", "cleaning"]).optional().default("available"),
  isActive: z.boolean().optional().default(true),
  description: z.string().trim().max(240).optional().default(""),
});

export const tableUpdateSchema = tableSchema.partial();

const dayHours = z.object({
  day: z.coerce.number().int().min(0).max(6),
  open: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
  close: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
  closed: z.boolean(),
});

export const settingsSchema = z.object({
  restaurantName: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(140).optional().default(""),
  description: z.string().trim().max(1200).optional().default(""),
  phone: z.string().trim().min(7).max(30),
  email: z.string().trim().email("Enter a valid contact email.").max(120),
  addressLine: z.string().trim().min(3).max(160),
  city: z.string().trim().min(2).max(120),
  mapUrl: z.string().trim().max(500).optional().default(""),
  social: z
    .object({
      instagram: z.string().trim().max(200).optional().default(""),
      facebook: z.string().trim().max(200).optional().default(""),
      x: z.string().trim().max(200).optional().default(""),
    })
    .optional()
    .default({}),
  openingHours: z.array(dayHours).length(7, "Opening hours must cover all seven days."),
  taxRate: z.coerce.number().min(0).max(30),
  deliveryFee: z.coerce.number().min(0).max(100),
  freeDeliveryThreshold: z.coerce.number().min(0).max(1000),
  reservationDurationMinutes: z.coerce.number().int().min(30).max(300),
  reservationBufferMinutes: z.coerce.number().int().min(0).max(120),
  minAdvanceHours: z.coerce.number().int().min(0).max(72),
  maxAdvanceDays: z.coerce.number().int().min(1).max(365),
  maxGuestsPerReservation: z.coerce.number().int().min(1).max(40),
  cancellationWindowHours: z.coerce.number().int().min(0).max(72),
});

export const reviewSchema = z.object({
  menuItem: z.string().refine((v) => /^[0-9a-fA-F]{24}$/.test(v), "Select a dish."),
  rating: z.coerce.number().int().min(1, "Choose a rating.").max(5),
  comment: z
    .string()
    .trim()
    .min(5, "Tell us a little more about your experience.")
    .max(600, "Keep your review under 600 characters."),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Your name is required.").max(80),
  email: z.string().trim().email("Enter a valid email address.").max(160),
  phone: z.string().trim().max(30).optional().default(""),
  subject: z.string().trim().min(3, "Add a subject.").max(120),
  message: z.string().trim().min(10, "Add a few more details.").max(2000),
});
