import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const VARIANTS = {
  primary:
    "bg-burgundy-600 text-cream-100 shadow-sm hover:bg-burgundy-700 active:bg-burgundy-800",
  gold: "bg-gold-400 text-charcoal-900 shadow-sm hover:bg-gold-300 active:bg-gold-500",
  outline:
    "border border-charcoal-200 bg-white text-charcoal-800 hover:border-burgundy-300 hover:bg-burgundy-50/40 hover:text-burgundy-700",
  ghost: "text-charcoal-600 hover:bg-charcoal-50 hover:text-charcoal-900",
  danger: "bg-red-600 text-white shadow-sm hover:bg-red-700",
  subtle: "bg-burgundy-50 text-burgundy-700 hover:bg-burgundy-100",
  dark: "bg-charcoal-800 text-cream-100 hover:bg-charcoal-900",
};

const SIZES = {
  sm: "h-9 gap-1.5 rounded-lg px-3.5 text-xs",
  md: "h-11 gap-2 rounded-xl px-5 text-sm",
  lg: "h-12 gap-2 rounded-xl px-6 text-sm",
  icon: "h-10 w-10 rounded-full",
};

export function buttonClass({ variant = "primary", size = "md", className } = {}) {
  return cn(
    "inline-flex items-center justify-center font-semibold tracking-tight transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60",
    VARIANTS[variant] || VARIANTS.primary,
    SIZES[size] || SIZES.md,
    className
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  loading = false,
  disabled,
  children,
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      className={buttonClass({ variant, size, className })}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}) {
  return (
    <Link href={href} className={buttonClass({ variant, size, className })} {...props}>
      {children}
    </Link>
  );
}
