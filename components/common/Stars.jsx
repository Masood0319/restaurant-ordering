"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function Stars({ rating = 0, size = "h-4 w-4", className }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          className={cn(
            size,
            value <= Math.round(rating) ? "fill-gold-400 text-gold-400" : "text-charcoal-200"
          )}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export function StarInput({ value, onChange, disabled }) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((rating) => (
        <button
          key={rating}
          type="button"
          role="radio"
          aria-checked={value === rating}
          aria-label={`${rating} star${rating === 1 ? "" : "s"}`}
          disabled={disabled}
          onClick={() => onChange(rating)}
          className="rounded p-0.5 transition hover:scale-110 disabled:cursor-not-allowed"
        >
          <Star
            className={cn(
              "h-7 w-7",
              rating <= value ? "fill-gold-400 text-gold-400" : "text-charcoal-200"
            )}
          />
        </button>
      ))}
    </div>
  );
}
