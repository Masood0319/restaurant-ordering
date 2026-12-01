import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ href = "/", variant = "dark", className, compact = false }) {
  const isLight = variant === "light";

  return (
    <Link href={href} className={cn("group flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex h-10 w-10 items-center justify-center rounded-full border",
          isLight
            ? "border-cream-300/40 bg-cream-100/10 text-cream-100"
            : "border-burgundy-200 bg-burgundy-600 text-cream-100"
        )}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M12 3c1.6 2.2 2.4 4.1 2.4 5.7 0 1.9-1.1 3.3-2.4 3.3s-2.4-1.4-2.4-3.3C9.6 7.1 10.4 5.2 12 3Z"
            fill="currentColor"
            opacity="0.9"
          />
          <path
            d="M5 12c2.2-.8 4-.7 5.2.3 1.3 1.1 1.5 2.7.6 3.7-.9 1-2.6 1.1-4.6.2C4.6 15.4 4.2 13.7 5 12Z"
            fill="currentColor"
            opacity="0.65"
          />
          <path
            d="M19 12c-2.2-.8-4-.7-5.2.3-1.3 1.1-1.5 2.7-.6 3.7.9 1 2.6 1.1 4.6.2 1.6-.8 2-2.5 1.2-4.2Z"
            fill="currentColor"
            opacity="0.65"
          />
          <path d="M12 14.5V21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </span>
      <span className="leading-tight">
        <span
          className={cn(
            "block font-display text-lg tracking-tight",
            isLight ? "text-cream-100" : "text-charcoal-900"
          )}
        >
          Saffron Table
        </span>
        {!compact ? (
          <span
            className={cn(
              "block text-[9px] font-semibold uppercase tracking-[0.28em]",
              isLight ? "text-cream-300/80" : "text-gold-600"
            )}
          >
            Kitchen &amp; Grill
          </span>
        ) : null}
      </span>
    </Link>
  );
}
