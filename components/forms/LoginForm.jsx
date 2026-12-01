"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { apiFetch } from "@/lib/client";
import { homeForRole } from "@/lib/utils";

const schema = z.object({
  email: z.string().trim().min(1, "Enter your email.").email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export function LoginForm({ nextPath, demoAccounts = [] }) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [failure, setFailure] = useState("");

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values) {
    setFailure("");
    try {
      const data = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(values),
      });

      toast.success(`Welcome back, ${data.user.fullName.split(" ")[0]}.`);
      const safeNext = nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : null;
      router.push(safeNext || data.redirectTo || homeForRole(data.user.role));
      router.refresh();
    } catch (error) {
      setFailure(error.message);
    }
  }

  return (
    <div>
      <p className="eyebrow">Welcome back</p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl">Sign in to your table</h1>
      <p className="mt-2 text-sm text-charcoal-500">
        New here?{" "}
        <Link href={`/register${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ""}`} className="link-quiet font-medium">
          Create an account
        </Link>
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        {failure ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {failure}
          </p>
        ) : null}

        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register("email")}
        />

        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Your password"
            error={errors.password?.message}
            className="[&_input]:pr-11"
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-[38px] rounded p-1 text-charcoal-400 hover:text-charcoal-700"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <Link href="/forgot-password" className="text-xs font-medium text-burgundy-700 hover:underline">
            Forgot your password?
          </Link>
          <span className="text-[11px] text-charcoal-400">Sessions stay signed in for 7 days</span>
        </div>

        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          <LogIn className="h-4 w-4" /> Sign in
        </Button>
      </form>

      {demoAccounts.length ? (
        <div className="mt-6 rounded-2xl border border-dashed border-charcoal-200 bg-white/70 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-400">
            Seeded demo accounts
          </p>
          <ul className="mt-2 space-y-1.5">
            {demoAccounts.map((account) => (
              <li key={account.email} className="flex items-center justify-between gap-2 text-xs">
                <span className="text-charcoal-500">
                  <span className="font-medium text-charcoal-700">{account.role}</span> ·{" "}
                  {account.email}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setValue("email", account.email, { shouldValidate: true });
                    setValue("password", account.password, { shouldValidate: true });
                  }}
                  className="shrink-0 rounded-md bg-burgundy-50 px-2 py-1 font-semibold text-burgundy-700 hover:bg-burgundy-100"
                >
                  Use
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[10px] leading-relaxed text-charcoal-400">
            Development-only shortcut. Seeded staff accounts must choose a new password on first
            sign-in.
          </p>
        </div>
      ) : null}
    </div>
  );
}
