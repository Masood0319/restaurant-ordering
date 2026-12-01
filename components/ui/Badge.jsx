import { cn } from "@/lib/utils";

const TONES = {
  neutral: "border-charcoal-200 bg-charcoal-50 text-charcoal-600",
  burgundy: "border-burgundy-200 bg-burgundy-50 text-burgundy-700",
  gold: "border-gold-200 bg-gold-50 text-gold-700",
  green: "border-emerald-200 bg-emerald-50 text-emerald-700",
  amber: "border-amber-200 bg-amber-50 text-amber-700",
  blue: "border-sky-200 bg-sky-50 text-sky-700",
  red: "border-red-200 bg-red-50 text-red-700",
};

export function Badge({ tone = "neutral", className, children, ...props }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
        TONES[tone] || TONES.neutral,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
