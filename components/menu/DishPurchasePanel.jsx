"use client";

import { useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { AddToCartButton } from "@/components/menu/AddToCartButton";
import { buttonClass } from "@/components/ui/Button";
import { formatCurrency } from "@/lib/utils";

export function DishPurchasePanel({ item, currency = "USD" }) {
  const [quantity, setQuantity] = useState(1);
  const available = item.isAvailable !== false;

  return (
    <div className="rounded-2xl border border-charcoal-100 bg-cream-50/70 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center rounded-xl border border-charcoal-200 bg-white">
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            disabled={quantity <= 1}
            aria-label="Decrease quantity"
            className="flex h-10 w-10 items-center justify-center text-charcoal-500 transition hover:text-burgundy-700 disabled:opacity-40"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-10 text-center text-sm font-semibold" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.min(50, value + 1))}
            disabled={quantity >= 50}
            aria-label="Increase quantity"
            className="flex h-10 w-10 items-center justify-center text-charcoal-500 transition hover:text-burgundy-700 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <p className="font-display text-2xl text-burgundy-700">
          {formatCurrency(Number(item.price) * quantity, currency)}
        </p>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <AddToCartButton
          item={item}
          quantity={quantity}
          disabled={!available}
          size="lg"
          className="flex-1"
          label="Add to cart"
        />
        <Link
          href="/cart"
          className={buttonClass({
            variant: "outline",
            size: "lg",
            className: "flex-1",
          })}
        >
          <ShoppingBag className="h-4 w-4" /> View cart
        </Link>
      </div>

      {!available ? (
        <p className="mt-3 text-xs font-medium text-red-600">
          This dish is sold out today. Try again tomorrow or pick another favourite.
        </p>
      ) : (
        <p className="mt-3 text-xs text-charcoal-400">
          Prepared to order in about {item.preparationTime || 20} minutes.
        </p>
      )}
    </div>
  );
}
