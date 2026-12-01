import { z } from "zod";
import { objectIdSchema } from "./menu.js";
import { phoneSchema } from "./auth.js";

export const orderCreateSchema = z
  .object({
    items: z
      .array(
        z.object({
          menuItem: objectIdSchema,
          quantity: z.coerce.number().int().min(1, "Quantity must be at least 1.").max(50),
        })
      )
      .min(1, "Your cart is empty.")
      .max(30, "Split very large orders into separate baskets."),
    orderType: z.enum(["delivery", "pickup", "dine-in"], {
      errorMap: () => ({ message: "Choose delivery, pickup or dine-in." }),
    }),
    contactPhone: phoneSchema,
    deliveryAddress: z
      .object({
        line1: z.string().trim().max(160).optional().default(""),
        city: z.string().trim().max(80).optional().default(""),
        postalCode: z.string().trim().max(20).optional().default(""),
        instructions: z.string().trim().max(240).optional().default(""),
      })
      .optional()
      .default({}),
    specialInstructions: z.string().trim().max(500).optional().default(""),
    paymentMethod: z.enum(["cash", "pay_at_restaurant", "online"], {
      errorMap: () => ({ message: "Choose a payment method." }),
    }),
  })
  .superRefine((data, ctx) => {
    if (data.orderType !== "delivery") return;
    if (!data.deliveryAddress?.line1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["deliveryAddress", "line1"],
        message: "A street address is required for delivery.",
      });
    }
    if (!data.deliveryAddress?.city) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["deliveryAddress", "city"],
        message: "A city is required for delivery.",
      });
    }
  });

export const orderStatusUpdateSchema = z.object({
  orderStatus: z
    .enum(["pending", "confirmed", "preparing", "ready", "out_for_delivery", "completed", "cancelled"])
    .optional(),
  note: z.string().trim().max(240).optional().default(""),
  cancelledReason: z.string().trim().max(240).optional().default(""),
});

export const orderQuerySchema = z.object({
  status: z
    .enum(["pending", "confirmed", "preparing", "ready", "out_for_delivery", "completed", "cancelled"])
    .optional(),
  q: z.string().trim().max(100).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const paymentVerifySchema = z.object({
  orderId: objectIdSchema,
  sessionId: z.string().trim().min(5).max(200),
});
