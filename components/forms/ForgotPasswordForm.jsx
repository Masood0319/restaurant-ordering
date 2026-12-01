"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, KeyRound, Mail } from "lucide-react";
import { Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { apiFetch } from "@/lib/client";
import { homeForRole } from "@/lib/utils";

const requestSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

const resetSchema = z
  .object({
    password: z
      .string()
      .min(8, "Use at least 8 characters.")
      .regex(/[A-Za-z]/, "Include at least one letter.")
      .regex(/\d/, "Include at least one number."),
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

function RequestReset() {
  const [sent, setSent] = useState(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(requestSchema), defaultValues: { email: "" } });

  async function onSubmit(values) {
    try {
      const data = await apiFetch("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify(values),
      });
      setSent(data);
    } catch (error) {
      toast.error(error.message);
    }
  }

  if (sent) {
    return (
      <div>
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <Mail className="h-5 w-5" />
        </span>
        <h1 className="mt-4 font-display text-2xl">Check your inbox</h1>
        <p className="mt-2 text-sm leading-relaxed text-charcoal-500">{sent.message}</p>
        {!sent.emailConfigured ? (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
            Email delivery is not configured on this deployment. The reset link was written to the
            server console instead. An administrator can also reset your password from the staff
            screen.
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/login" className="text-sm font-medium text-burgundy-700 hover:underline">
            Back to sign in
          </Link>
          <button
            type="button"
            onClick={() => setSent(null)}
            className="text-sm text-charcoal-400 hover:text-charcoal-700"
          >
            Try another email
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="eyebrow">Account help</p>
      <h1 className="mt-2 font-display text-3xl">Forgot your password?</h1>
      <p className="mt-2 text-sm leading-relaxed text-charcoal-500">
        Enter the email on your account and we will send a link to choose a new password. Links
        expire after one hour.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register("email")}
        />
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          <Mail className="h-4 w-4" /> Send reset link
        </Button>
      </form>

      <Link
        href="/login"
        className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-charcoal-500 hover:text-burgundy-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
      </Link>
    </div>
  );
}

function CompleteReset({ token }) {
  const router = useRouter();
  const [failure, setFailure] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  async function onSubmit(values) {
    setFailure("");
    try {
      await apiFetch("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, ...values }),
      });
      const me = await apiFetch("/api/auth/me");
      toast.success("Password updated. You are signed in.");
      router.push(me?.user ? homeForRole(me.user.role) : "/");
      router.refresh();
    } catch (error) {
      setFailure(error.message);
    }
  }

  return (
    <div>
      <p className="eyebrow">Almost done</p>
      <h1 className="mt-2 font-display text-3xl">Choose a new password</h1>
      <p className="mt-2 text-sm text-charcoal-500">
        Your reset link is valid for one hour. Choosing a new password signs out other sessions.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        {failure ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {failure}
          </p>
        ) : null}
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <Input
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          <KeyRound className="h-4 w-4" /> Update password
        </Button>
      </form>

      <Link
        href="/forgot-password"
        className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-charcoal-500 hover:text-burgundy-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Request a new link
      </Link>
    </div>
  );
}

export function ForgotPasswordForm({ token }) {
  return token ? <CompleteReset token={token} /> : <RequestReset />;
}
