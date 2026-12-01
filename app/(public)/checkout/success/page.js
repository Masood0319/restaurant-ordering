import { redirect } from "next/navigation";
import Link from "next/link";
import mongoose from "mongoose";
import { CheckCircle2, Clock, MapPin, ReceiptText, ShoppingBag } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getPublicSettingsSafe } from "@/lib/settings";
import { StatusBadge } from "@/components/common/StatusBadge";
import { VerifyPayment } from "@/components/cart/VerifyPayment";
import { ButtonLink } from "@/components/ui/Button";
import {
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  formatCurrency,
  formatDateTime,
} from "@/lib/utils";
import Order from "@/models/Order";

export const dynamic = "force-dynamic";

export const metadata = { title: "Order confirmed" };

export default async function CheckoutSuccessPage({ searchParams }) {
  const params = await searchParams;
  const user = await getSession();
  if (!user) redirect("/login?next=/checkout/success");

  const settings = await getPublicSettingsSafe();
  const orderId = params.order;

  if (!orderId || !mongoose.isValidObjectId(orderId)) {
    return (
      <section className="container-page py-16 text-center">
        <h1 className="font-display text-3xl">No order to show</h1>
        <p className="mt-2 text-sm text-charcoal-500">
          Open your order history to see recent orders.
        </p>
        <ButtonLink href="/customer/orders" className="mt-6">
          View my orders
        </ButtonLink>
      </section>
    );
  }

  const order = await Order.findOne({ _id: orderId, customer: user.id }).lean();

  if (!order) {
    return (
      <section className="container-page py-16 text-center">
        <h1 className="font-display text-3xl">Order not found</h1>
        <p className="mt-2 text-sm text-charcoal-500">
          This order does not belong to your account.
        </p>
        <ButtonLink href="/customer/orders" className="mt-6">
          View my orders
        </ButtonLink>
      </section>
    );
  }

  const needsVerification =
    order.paymentMethod === "online" && order.paymentStatus !== "paid" && Boolean(params.session_id);

  return (
    <section className="bg-cream-50/50">
      <div className="container-page py-12 sm:py-16">
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60">
              <CheckCircle2 className="h-8 w-8" />
            </span>
            <p className="eyebrow mt-6">Order placed</p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl">
              Thank you, {user.fullName.split(" ")[0]}.
            </h1>
            <p className="mt-2 text-sm text-charcoal-500">
              The kitchen has received order{" "}
              <span className="font-semibold text-charcoal-800">{order.orderNumber}</span>.
              We will send updates as it moves through service.
            </p>
          </div>

          {needsVerification ? (
            <div className="mt-6">
              <VerifyPayment orderId={String(order._id)} sessionId={String(params.session_id)} />
            </div>
          ) : null}

          <div className="card mt-8 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal-100 bg-white px-6 py-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-charcoal-400">Order</p>
                <p className="font-display text-lg text-charcoal-900">{order.orderNumber}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={order.orderStatus} />
                <StatusBadge status={order.paymentStatus} />
              </div>
            </div>

            <div className="grid gap-5 p-6 sm:grid-cols-2">
              <div>
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-charcoal-400">
                  <MapPin className="h-3.5 w-3.5 text-gold-600" />
                  {ORDER_TYPE_LABELS[order.orderType]}
                </p>
                <p className="mt-1.5 text-sm text-charcoal-700">
                  {order.orderType === "delivery"
                    ? `${order.deliveryAddress?.line1}, ${order.deliveryAddress?.city}`
                    : order.orderType === "dine-in"
                      ? "Served in the dining room"
                      : `${settings.addressLine}, ${settings.city}`}
                </p>
                <p className="mt-1 text-xs text-charcoal-400">
                  {formatDateTime(order.createdAt)} · {order.contactPhone}
                </p>
              </div>

              <div>
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-charcoal-400">
                  <Clock className="h-3.5 w-3.5 text-gold-600" /> Estimated ready
                </p>
                <p className="mt-1.5 text-sm text-charcoal-700">
                  {order.estimatedReadyAt ? formatDateTime(order.estimatedReadyAt) : "About 35 minutes"}
                </p>
                <p className="mt-1 text-xs text-charcoal-400">
                  {PAYMENT_METHOD_LABELS[order.paymentMethod]} ·{" "}
                  {order.paymentStatus === "paid" ? "Settled" : "Due at fulfilment"}
                </p>
              </div>
            </div>

            <ul className="divide-y divide-charcoal-100 border-t border-charcoal-100 px-6">
              {order.items.map((item) => (
                <li key={item.name} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span className="text-charcoal-700">
                    {item.quantity} × {item.name}
                  </span>
                  <span className="font-medium text-charcoal-800">
                    {formatCurrency(item.price * item.quantity, settings.currency)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="border-t border-charcoal-100 bg-cream-50/60 px-6 py-4">
              <dl className="ml-auto max-w-xs space-y-1.5 text-sm">
                <div className="flex justify-between text-charcoal-500">
                  <dt>Subtotal</dt>
                  <dd>{formatCurrency(order.subtotal, settings.currency)}</dd>
                </div>
                <div className="flex justify-between text-charcoal-500">
                  <dt>Tax</dt>
                  <dd>{formatCurrency(order.tax, settings.currency)}</dd>
                </div>
                <div className="flex justify-between text-charcoal-500">
                  <dt>Delivery</dt>
                  <dd>{formatCurrency(order.deliveryFee, settings.currency)}</dd>
                </div>
                <div className="flex justify-between border-t border-charcoal-200 pt-1.5 font-semibold text-charcoal-900">
                  <dt>Total</dt>
                  <dd>{formatCurrency(order.totalAmount, settings.currency)}</dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <ButtonLink href={`/customer/orders/${order._id}`}>
              <ReceiptText className="h-4 w-4" /> Track this order
            </ButtonLink>
            <ButtonLink href="/menu" variant="outline">
              <ShoppingBag className="h-4 w-4" /> Order something else
            </ButtonLink>
          </div>

          <p className="mt-6 text-center text-xs text-charcoal-400">
            Questions about this order? Call{" "}
            <Link href="/contact" className="link-quiet">
              the restaurant
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
