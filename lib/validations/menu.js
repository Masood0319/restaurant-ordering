import { z } from "zod";

export const objectIdSchema = z
  .string()
  .refine((value) => /^[0-9a-fA-F]{24}$/.test(value), "Select a valid record.");

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required.").max(60),
  description: z.string().trim().max(300).optional().default(""),
  image: z
    .string()
    .trim()
    .max(500)
    .refine((value) => value === "" || /^(https?:\/\/|\/)/.test(value), "Enter a valid image URL.")
    .optional()
    .default(""),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
});

export const menuItemSchema = z.object({
  name: z.string().trim().min(2, "Dish name is required.").max(100),
  description: z
    .string()
    .trim()
    .min(10, "Add a short description (at least 10 characters).")
    .max(600),
  price: z.coerce
    .number({ invalid_type_error: "Enter a price." })
    .min(0, "Price cannot be negative.")
    .max(100000),
  category: objectIdSchema,
  image: z
    .string()
    .trim()
    .max(500)
    .refine((value) => value === "" || /^(https?:\/\/|\/)/.test(value), "Enter a valid image URL.")
    .optional()
    .default(""),
  ingredients: z
    .array(z.string().trim().min(1).max(80))
    .max(20, "Keep the ingredient list under 20 items.")
    .optional()
    .default([]),
  preparationTime: z.coerce.number().int().min(1, "At least 1 minute.").max(240).optional().default(20),
  isVegetarian: z.boolean().optional().default(false),
  isAvailable: z.boolean().optional().default(true),
  popularity: z.coerce.number().int().min(0).max(100000).optional().default(0),
  calories: z.coerce.number().int().min(0).max(5000).optional(),
});

export const menuItemUpdateSchema = menuItemSchema.partial();

export const categoryUpdateSchema = categorySchema.partial();

export const menuQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  vegetarian: z.enum(["true", "false"]).optional(),
  available: z.enum(["true", "false"]).optional(),
  sort: z.enum(["popular", "price-asc", "price-desc", "newest", "name"]).optional(),
});
