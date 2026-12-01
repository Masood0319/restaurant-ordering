import { cn } from "@/lib/utils";

const TONES = {
  burgundy: "bg-burgundy-50 text-burgundy-700",
  gold: "bg-gold-50 text-gold-700",
  green: "bg-emerald-50 text-emerald-700",
  blue: "bg-sky-50 text-sky-700",
  neutral: "bg-charcoal-50 text-charcoal-600",
};

export function StatCard({ label, value, hint, icon: Icon, tone = "burgundy", className }) {
  return (
    <div className={cn("card p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wider text-charcoal-400">{label}</p>
        {Icon ? (
          <span
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
              TONES[tone] || TONES.burgundy
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <p className="mt-3 font-display text-2xl leading-none text-charcoal-900 sm:text-[26px]">
        {value}
      </p>
      {hint ? <p className="mt-2 text-xs text-charcoal-400">{hint}</p> : null}
    </div>
  );
}
