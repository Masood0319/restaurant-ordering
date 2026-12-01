import { z } from "zod";

const email = z
  .string({ required_error: "Email is required." })
  .trim()
  .toLowerCase()
  .email("Enter a valid email address.")
  .max(160, "Email is too long.");

const phone = z
  .string()
  .trim()
  .min(7, "Enter a contact number with at least 7 digits.")
  .max(30, "Contact number is too long.")
  .regex(/^[+()\-\s\d]+$/, "Use digits, spaces, +, - or parentheses only.");

const strongPassword = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Password must be 72 characters or fewer.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/\d/, "Include at least one number.");

export const registerSchema = z
  .object({
    fullName: z
      .string({ required_error: "Your name is required." })
      .trim()
      .min(2, "Enter your full name.")
      .max(80, "Name is too long."),
    email,
    phone,
    password: strongPassword,
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: strongPassword,
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(20, "This reset link is invalid."),
    password: strongPassword,
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(80),
  phone,
  profileImage: z
    .string()
    .trim()
    .max(500)
    .refine((value) => value === "" || /^(https?:\/\/|\/)/.test(value), {
      message: "Use an https image URL or an uploaded image path.",
    })
    .optional()
    .default(""),
  address: z
    .object({
      line1: z.string().trim().max(160).optional().default(""),
      city: z.string().trim().max(80).optional().default(""),
      postalCode: z.string().trim().max(20).optional().default(""),
      instructions: z.string().trim().max(240).optional().default(""),
    })
    .optional()
    .default({}),
  preferences: z
    .object({
      orderUpdates: z.boolean().optional(),
      reservationUpdates: z.boolean().optional(),
      promotions: z.boolean().optional(),
    })
    .optional()
    .default({}),
});

export const createUserSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  email,
  phone: phone.optional().or(z.literal("")).default(""),
  password: strongPassword,
  role: z.enum(["staff", "customer", "admin"]).default("staff"),
});

export const updateUserSchema = z.object({
  fullName: z.string().trim().min(2).max(80).optional(),
  phone: phone.optional().or(z.literal("")),
  role: z.enum(["staff", "customer", "admin"]).optional(),
  isActive: z.boolean().optional(),
  password: strongPassword.optional(),
});

export { email as emailSchema, phone as phoneSchema };
