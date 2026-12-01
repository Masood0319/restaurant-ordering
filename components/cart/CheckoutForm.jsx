"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Banknote,
  Bike,
  CreditCard,
  Loader2,
  Lock,
  ShoppingBag,
  Store,
  UtensilsCrossed,
} from "lucide-react";
import { Input, Select, Textarea, Checkbox } from "@/components/ui/Field";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useCart } from "@/context/CartProvider";
import { apiFetch } from "@/lib/client";
import { cn, formatCurrency } from "@/lib/utils";

const schema = z
  .object({
    contactPhone: z
      .string()
      .trim()
      .min(7, "Enter a contact number with at least 7 digits.")
      .max(30)
      .regex(/^[+()\-\s\d]+$/, "Use digits, spaces, +, - or parentheses only."),
    orderType: z.enum(["delivery", "pickup", "dine-in"]),
    line1: z.string().trim().max(160).optional().default(""),
    city: z.string().trim().max(80).optional().default(""),
    postalCode: z.string().trim().max(20).optional().default(""),
    addressInstructions: z.string().trim().max(240).optional().default(""),
    specialInstructions: z.string().trim().max(500).optional().default(""),
    paymentMethod: z.enum(["cash", "pay_at_restaurant", "online"]),
    saveAddress: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.orderType !== "delivery") return;
    if (!data.line1) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["line1"], message: "Street address is required." });
    }
    if (!data.city) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["city"], message: "City is required." });
    }
  });

const ORDER_TYPES = [
  { value: "delivery", label: "Delivery", icon: Bike, hint: "To your door" },
  { value: "pickup", label: "Pickup", icon: ShoppingBag, hint: "Collect at the bar" },
  { value: "dine-in", label: "Dine in", icon: UtensilsCrossed, hint: "Served at your table" },
];

function round(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function CheckoutForm({ user, settings }) {
  const router = useRouter();
  const { items, subtotal, clear, ready } = useCart();
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      contactPhone: user.phone || "",
      orderType: "delivery",
      line1: user.address?.line1 || "",
      city: user.address?.city || "",
      postalCode: user.address?.postalCode || "",
      addressInstructions: "",
      specialInstructions: "",
      paymentMethod: settings.onlinePaymentsEnabled ? "online" : "cash",
      saveAddress: false,
    },
  });

  const orderType = watch("orderType");
  const paymentMethod = watch("paymentMethod");
  const saveAddress = watch("saveAddress");

  const tax = round((subtotal * Number(settings.taxRate || 0)) / 100);
  const deliveryApplies =
    orderType === "delivery" &&
    !(Number(settings.freeDeliveryThreshold) > 0 && subtotal >= Number(settings.freeDeliveryThreshold));
  const deliveryFee = deliveryApplies ? Number(settings.deliveryFee || 0) : 0;
  const total = round(subtotal + tax + deliveryFee);

  if (!ready) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-charcoal-100 bg-white p-8 text-sm text-charcoal-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading your basket…
      </div>
    );
  }

  if (!items.length) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Nothing to check out yet"
        description="Add a few dishes from the menu and your order summary will appear here."
        action={<ButtonLink href="/menu">Browse the menu</ButtonLink>}
        className="py-16"
      />
    );
  }

  async function onSubmit(values) {
    setFailure("");
    setSubmitting(true);

    try {
      const payload = {
        items: items.map((item) => ({ menuItem: item.id, quantity: item.quantity })),
        orderType: values.orderType,
        contactPhone: values.contactPhone,
        deliveryAddress: {
          line1: values.line1,
          city: values.city,
          postalCode: values.postalCode,
          instructions: values.addressInstructions,
        },
        specialInstructions: values.specialInstructions,
        paymentMethod: values.paymentMethod,
      };

      const data = await apiFetch("/api/orders", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      const order = data.order;

      if (
        values.saveAddress &&
        values.orderType === "delivery" &&
        (values.line1 !== (user.address?.line1 || "") || values.city !== (user.address?.city || ""))
      ) {
        try {
          await apiFetch("/api/auth/profile", {
            method: "PATCH",
            body: JSON.stringify({
              fullName: user.fullName,
              phone: values.contactPhone,
              profileImage: user.profileImage || "",
              address: {
                ...(user.address || {}),
                line1: values.line1,
                city: values.city,
                postalCode: values.postalCode,
              },
              preferences: user.preferences || {},
            }),
          });
        } catch {
          // A saved-address failure must not block a placed order.
        }
      }

      clear();

      if (values.paymentMethod === "online") {
        try {
          const payment = await apiFetch("/api/payments/checkout", {
            method: "POST",
            body: JSON.stringify({ orderId: order.id }),
          });
          if (payment?.url) {
            window.location.assign(payment.url);
            return;
          }
        } catch (paymentError) {
          toast.error(`Order placed, but payment could not start: ${paymentError.message}`);
        }
      }

      router.push(`/checkout/success?order=${order.id}`);
    } catch (error) {
      if (error.status === 401) {
        router.push("/login?next=/checkout");
        return;
      }
      setFailure(error.message);
      toast.error(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="space-y-5">
        {failure ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {failure}
          </div>
        ) : null}

        <section className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl">How would you like it?</h2>
            <span className="text-[11px] uppercase tracking-wider text-charcoal-400">
              1 · Fulfilment
            </span>
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
            {ORDER_TYPES.map((type) => (
              <label
                key={type.value}
                className={cn(
                  "flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5 transition",
                  orderType === type.value
                    ? "border-burgundy-500 bg-burgundy-50/60 ring-1 ring-burgundy-500/20"
                    : "border-charcoal-200 bg-white hover:border-burgundy-200"
                )}
              >
                <input
                  type="radio"
                  value={type.value}
                  {...register("orderType")}
                  className="mt-0.5 h-4 w-4 text-burgundy-600 focus:ring-burgundy-500"
                />
                <span>
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-charcoal-900">
                    <type.icon className="h-3.5 w-3.5 text-burgundy-600" /> {type.label}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-charcoal-400">{type.hint}</span>
                </span>
              </label>
            ))}
          </div>

          {orderType === "delivery" ? (
            <div className="mt-5 space-y-4 rounded-xl border border-charcoal-100 bg-cream-50/50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-400">
                Delivery address
              </p>
              <Input
                label="Street address"
                placeholder="218 Larkin Street, Apt 4"
                error={errors.line1?.message}
                {...register("line1")}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="City"
                  placeholder="San Francisco"
                  error={errors.city?.message}
                  {...register("city")}
                />
                <Input
                  label="Postal code"
                  placeholder="94102"
                  error={errors.postalCode?.message}
                  {...register("postalCode")}
                />
              </div>
              <Input
                label="Driver instructions (optional)"
                placeholder="Gate code, buzzer, leave at the door…"
                {...register("addressInstructions")}
              />
              <Checkbox
                label="Save this address to my profile"
                {...register("saveAddress")}
                defaultChecked={false}
              />
              {saveAddress ? null : null}
            </div>
          ) : null}

          <div className="mt-5">
            <Input
              label="Contact number"
              type="tel"
              placeholder="+1 (415) 555-0134"
              error={errors.contactPhone?.message}
              {...register("contactPhone")}
            />
          </div>

          <div className="mt-5">
            <Textarea
              label="Notes for the kitchen (optional)"
              placeholder="Allergies, spice level, no onions…"
              error={errors.specialInstructions?.message}
              {...register("specialInstructions")}
            />
          </div>
        </section>

        <section className="card p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl">Payment</h2>
            <span className="text-[11px] uppercase tracking-wider text-charcoal-400">2 · Payment</span>
          </div>

          <div className="mt-4 space-y-2.5">
            {[
              {
                value: "cash",
                label: "Cash on delivery",
                hint: "Pay the driver when your food arrives.",
                icon: Banknote,
                enabled: orderType === "delivery",
                disabledHint: "Available for delivery orders only.",
              },
              {
                value: "pay_at_restaurant",
                label: "Pay at the restaurant",
                hint: "Settle the bill when you collect or finish dining.",
                icon: Store,
                enabled: true,
              },
              {
                value: "online",
                label: "Card payment (online)",
                hint: settings.onlinePaymentsEnabled
                  ? "Secure checkout with Stripe. Test mode when using test keys."
                  : "Card payments are not configured on this deployment.",
                icon: CreditCard,
                enabled: settings.onlinePaymentsEnabled,
                disabledHint: "Add Stripe keys to enable card payments.",
              },
            ].map((option) => {
              const disabled = !option.enabled;
              return (
                <label
                  key={option.value}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition",
                    paymentMethod === option.value
                      ? "border-burgundy-500 bg-burgundy-50/60"
                      : "border-charcoal-200 bg-white hover:border-burgundy-200",
                    disabled && "cursor-not-allowed opacity-55"
                  )}
                >
                  <input
                    type="radio"
                    value={option.value}
                    {...register("paymentMethod")}
                    disabled={disabled}
                    className="mt-0.5 h-4 w-4 text-burgundy-600 focus:ring-burgundy-500"
                  />
                  <span className="flex-1">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-charcoal-900">
                      <option.icon className="h-3.5 w-3.5 text-burgundy-600" /> {option.label}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-charcoal-400">
                      {disabled ? option.disabledHint : option.hint}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>

          <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-charcoal-400">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" />
            Payments are verified on our server. We never store card details, and no order is marked
            paid until the provider confirms it.
          </p>
        </section>
      </div>

      <aside className="card p-6 lg:sticky lg:top-24">
        <h2 className="font-display text-xl">Your order</h2>

        <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
          {items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
              <span className="min-w-0">
                <span className="block truncate text-charcoal-700">{item.name}</span>
                <span className="text-xs text-charcoal-400">
                  {item.quantity} × {formatCurrency(item.price, settings.currency)}
                </span>
              </span>
              <span className="shrink-0 font-medium text-charcoal-800">
                {formatCurrency(item.price * item.quantity, settings.currency)}
              </span>
            </li>
          ))}
        </ul>

        <dl className="mt-5 space-y-2 border-t border-charcoal-100 pt-4 text-sm">
          <div className="flex justify-between text-charcoal-600">
            <dt>Subtotal</dt>
            <dd>{formatCurrency(subtotal, settings.currency)}</dd>
          </div>
          <div className="flex justify-between text-charcoal-600">
            <dt>Tax ({settings.taxRate}%)</dt>
            <dd>{formatCurrency(tax, settings.currency)}</dd>
          </div>
          <div className="flex justify-between text-charcoal-600">
            <dt>Delivery</dt>
            <dd>{deliveryFee ? formatCurrency(deliveryFee, settings.currency) : "—"}</dd>
          </div>
          <div className="flex items-baseline justify-between border-t border-charcoal-100 pt-3">
            <dt className="font-semibold text-charcoal-900">Total</dt>
            <dd className="font-display text-2xl text-burgundy-700">
              {formatCurrency(total, settings.currency)}
            </dd>
          </div>
        </dl>

        <Button type="submit" size="lg" className="mt-5 w-full" loading={submitting}>
          {paymentMethod === "online" ? "Continue to payment" : "Place order"}
        </Button>

        <p className="mt-3 text-center text-[11px] leading-relaxed text-charcoal-400">
          By placing this order you agree to our kitchen timing and cancellation policy. Order
          totals are recalculated on the server from live menu prices.
        </p>
        <Link href="/cart" className="link-quiet mt-3 block text-center text-xs">
          Back to cart
        </Link>
      </aside>
    </form>
  );
}
