"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck, Utensils } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/context/CartProvider";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatCurrency } from "@/lib/utils";

function round(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function CartView({ settings }) {
  const { items, ready, setQuantity, remove, clear, subtotal, count } = useCart();

  if (!ready) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="card space-y-4 p-6">
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex gap-4">
              <Skeleton className="h-20 w-24 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="h-8 w-28" />
              </div>
            </div>
          ))}
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (!items.length) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Your basket is empty"
        description="Add something from the grill, the tandoor or the dessert trolley — your cart is saved on this device."
        action={<ButtonLink href="/menu">Explore the menu</ButtonLink>}
        className="py-20"
      />
    );
  }

  const taxRate = Number(settings.taxRate) || 0;
  const tax = round((subtotal * taxRate) / 100);
  const total = round(subtotal + tax);
  const freeDeliveryFrom = Number(settings.freeDeliveryThreshold) || 0;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div>
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-charcoal-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-charcoal-900">
              {count} {count === 1 ? "item" : "items"}
            </h2>
            <button
              type="button"
              onClick={() => {
                clear();
                toast.success("Cart cleared.");
              }}
              className="text-xs font-medium text-charcoal-400 hover:text-red-600"
            >
              Clear cart
            </button>
          </div>

          <ul className="divide-y divide-charcoal-100">
            {items.map((item) => (
              <li key={item.id} className="flex gap-4 p-5">
                <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-cream-100">
                  {item.image ? (
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-charcoal-300">
                      <Utensils className="h-6 w-6" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/menu/${item.id}`}
                        className="block truncate text-sm font-semibold text-charcoal-900 hover:text-burgundy-700"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-charcoal-400">
                        {formatCurrency(item.price, settings.currency)} each
                      </p>
                    </div>
                    <p className="shrink-0 font-display text-base text-burgundy-700">
                      {formatCurrency(item.price * item.quantity, settings.currency)}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center rounded-lg border border-charcoal-200 bg-white">
                      <button
                        type="button"
                        onClick={() => setQuantity(item.id, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        aria-label={`Reduce quantity of ${item.name}`}
                        className="flex h-8 w-8 items-center justify-center text-charcoal-500 hover:text-burgundy-700 disabled:opacity-40"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity(item.id, item.quantity + 1)}
                        disabled={item.quantity >= 50}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="flex h-8 w-8 items-center justify-center text-charcoal-500 hover:text-burgundy-700 disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        remove(item.id);
                        toast.success(`${item.name} removed.`);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-charcoal-400 transition hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between gap-3 border-t border-charcoal-100 bg-cream-50/60 px-5 py-4">
            <Link href="/menu" className="link-quiet text-sm">
              ← Continue shopping
            </Link>
            <span className="text-xs text-charcoal-400">Cart saved on this device</span>
          </div>
        </div>
      </div>

      <aside className="card p-6 lg:sticky lg:top-24">
        <h2 className="font-display text-xl">Order summary</h2>

        <dl className="mt-5 space-y-2.5 text-sm">
          <div className="flex justify-between text-charcoal-600">
            <dt>Subtotal</dt>
            <dd>{formatCurrency(subtotal, settings.currency)}</dd>
          </div>
          <div className="flex justify-between text-charcoal-600">
            <dt>Estimated tax ({taxRate}%)</dt>
            <dd>{formatCurrency(tax, settings.currency)}</dd>
          </div>
          <div className="flex justify-between text-charcoal-400">
            <dt>Delivery</dt>
            <dd>Calculated at checkout</dd>
          </div>
          <div className="flex justify-between border-t border-charcoal-100 pt-3 text-base font-semibold text-charcoal-900">
            <dt>Estimated total</dt>
            <dd className="font-display text-xl text-burgundy-700">
              {formatCurrency(total, settings.currency)}
            </dd>
          </div>
        </dl>

        <p className="mt-3 flex items-start gap-2 rounded-xl bg-cream-50 px-3 py-2.5 text-[11px] leading-relaxed text-charcoal-500">
          <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" />
          Delivery from {formatCurrency(settings.deliveryFee, settings.currency)}
          {freeDeliveryFrom > 0
            ? `, free on orders over ${formatCurrency(freeDeliveryFrom, settings.currency)}.`
            : "."}{" "}
          Final totals are calculated by the kitchen at checkout.
        </p>

        <ButtonLink href="/checkout" size="lg" className="mt-5 w-full">
          Continue to checkout <ArrowRight className="h-4 w-4" />
        </ButtonLink>

        <Button
          variant="ghost"
          size="sm"
          className="mt-2 w-full"
          onClick={() => {
            clear();
            toast.success("Cart cleared.");
          }}
        >
          Empty cart
        </Button>
      </aside>
    </div>
  );
}
