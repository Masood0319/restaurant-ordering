"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { apiFetch } from "@/lib/client";

const schema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name.").max(80),
    email: z.string().trim().email("Enter a valid email address.").max(160),
    phone: z
      .string()
      .trim()
      .min(7, "Enter a contact number.")
      .max(30)
      .regex(/^[+()\-\s\d]+$/, "Use digits, spaces, +, - or parentheses only."),
    password: z
      .string()
      .min(8, "Use at least 8 characters.")
      .max(72)
      .regex(/[A-Za-z]/, "Include at least one letter.")
      .regex(/\d/, "Include at least one number."),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export function RegisterForm({ nextPath }) {
  const router = useRouter();
  const [failure, setFailure] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { fullName: "", email: "", phone: "", password: "", confirmPassword: "" },
  });

  async function onSubmit(values) {
    setFailure("");
    try {
      await apiFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(values),
      });
      toast.success("Your account is ready.");
      const safeNext = nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : null;
      router.push(safeNext || "/customer/dashboard");
      router.refresh();
    } catch (error) {
      setFailure(error.message);
    }
  }

  return (
    <div>
      <p className="eyebrow">Join the table</p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl">Create your account</h1>
      <p className="mt-2 text-sm text-charcoal-500">
        Already a guest?{" "}
        <Link href={`/login${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ""}`} className="link-quiet font-medium">
          Sign in
        </Link>
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        {failure ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {failure}
          </p>
        ) : null}

        <Input
          label="Full name"
          autoComplete="name"
          placeholder="Aisha Rahman"
          error={errors.fullName?.message}
          {...register("fullName")}
        />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register("email")}
        />
        <Input
          label="Contact number"
          type="tel"
          autoComplete="tel"
          placeholder="+92 (937) 555-0134"
          error={errors.phone?.message}
          {...register("phone")}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            error={errors.password?.message}
            {...register("password")}
          />
          <Input
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            placeholder="Repeat password"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />
        </div>

        <p className="text-[11px] leading-relaxed text-charcoal-400">
          By creating an account you agree to our reservation and ordering policies. We never store
          card details and you can deactivate your account at any time.
        </p>

        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          <UserPlus className="h-4 w-4" /> Create account
        </Button>
      </form>
    </div>
  );
}
