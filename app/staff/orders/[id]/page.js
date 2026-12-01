import Link from "next/link";
import { notFound } from "next/navigation";
import mongoose from "mongoose";
import { ArrowLeft, MapPin, Phone, StickyNote } from "lucide-react";
import { connectDB } from "@/lib/mongodb";
import { getPublicSettingsSafe } from "@/lib/settings";
import { serializeOrder } from "@/lib/orders";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { OrderStatusPanel } from "@/components/staff/OrderStatusPanel";
import { OrderTimeline } from "@/components/customer/OrderTimeline";
import {
  formatCurrency,
  formatDateTime,
  ORDER_STATUS_LABELS,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/utils";
import Order from "@/models/Order";

export const dynamic = "force-dynamic";

export const metadata = { title: "Order detail" };

export default async function StaffOrderDetailPage({ params }) {
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) notFound();

  const settings = await getPublicSettingsSafe();
  await connectDB();
  const order = await Order.findById(id).populate("customer", "fullName email phone").lean();
  if (!order) notFound();

  const data = serializeOrder(order);
  const currency = settings.currency;

  return (
    <div className="max-w-4xl">
      <Link
        href="/staff/orders"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-charcoal-500 hover:text-burgundy-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to live orders
      </Link>

      <PageHeader
        eyebrow={ORDER_TYPE_LABELS[data.orderType]}
        title={data.orderNumber}
        description={`Placed ${formatDateTime(data.createdAt)} · ${data.items.reduce(
          (sum, item) => sum + item.quantity,
          0
        )} items`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={data.orderStatus} />
            <StatusBadge status={data.paymentStatus} />
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <section className="card overflow-hidden">
            <h2 className="border-b border-charcoal-100 px-5 py-4 text-base font-semibold text-charcoal-900">
              Items
            </h2>
            <ul className="divide-y divide-charcoal-100">
              {data.items.map((item) => (
                <li key={`${item.menuItem}-${item.name}`} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="flex h-8 w-10 shrink-0 items-center justify-center rounded-lg bg-burgundy-50 text-xs font-bold text-burgundy-700">
                    ×{item.quantity}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-charcoal-800">{item.name}</p>
                    <p className="text-xs text-charcoal-400">
                      {formatCurrency(item.price, currency)} each
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-charcoal-800">
                    {formatCurrency(item.price * item.quantity, currency)}
                  </p>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t border-charcoal-100 bg-cream-50/50 px-5 py-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-charcoal-500">Subtotal</dt>
                <dd>{formatCurrency(data.subtotal, currency)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-charcoal-500">Tax</dt>
                <dd>{formatCurrency(data.tax, currency)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-charcoal-500">Delivery</dt>
                <dd>{formatCurrency(data.deliveryFee, currency)}</dd>
              </div>
              <div className="flex justify-between border-t border-charcoal-100 pt-2 text-base font-semibold text-charcoal-900">
                <dt>Total</dt>
                <dd>{formatCurrency(data.totalAmount, currency)}</dd>
              </div>
            </dl>
          </section>

          <section className="card p-5">
            <h2 className="text-base font-semibold text-charcoal-900">Status</h2>
            <p className="mt-1 text-xs text-charcoal-400">
              Current: {ORDER_STATUS_LABELS[data.orderStatus]} ·{" "}
              {PAYMENT_METHOD_LABELS[data.paymentMethod] || data.paymentMethod}
            </p>
            <div className="mt-4">
              <OrderStatusPanel
                orderId={data.id}
                orderNumber={data.orderNumber}
                status={data.orderStatus}
                size="md"
              />
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-charcoal-900">Customer</h2>
            <p className="mt-2 text-sm font-medium text-charcoal-800">
              {data.customer?.fullName || "Guest"}
            </p>
            {data.customer?.email ? (
              <p className="text-xs text-charcoal-400">{data.customer.email}</p>
            ) : null}
            <p className="mt-2 flex items-center gap-1.5 text-xs text-charcoal-500">
              <Phone className="h-3.5 w-3.5" /> {data.contactPhone}
            </p>
            {data.orderType === "delivery" ? (
              <div className="mt-3 flex gap-1.5 rounded-lg bg-cream-50 px-3 py-2 text-xs text-charcoal-500">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  {data.deliveryAddress?.line1}
                  {data.deliveryAddress?.city ? `, ${data.deliveryAddress.city}` : ""}
                  {data.deliveryAddress?.postalCode ? ` ${data.deliveryAddress.postalCode}` : ""}
                  {data.deliveryAddress?.instructions ? (
                    <span className="mt-1 block text-charcoal-400">
                      {data.deliveryAddress.instructions}
                    </span>
                  ) : null}
                </span>
              </div>
            ) : null}
          </section>

          {data.specialInstructions ? (
            <section className="card p-5">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-charcoal-900">
                <StickyNote className="h-4 w-4 text-gold-600" /> Kitchen note
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-charcoal-600">
                {data.specialInstructions}
              </p>
            </section>
          ) : null}

          <section className="card p-5">
            <h2 className="text-sm font-semibold text-charcoal-900">Timeline</h2>
            <div className="mt-3">
              <OrderTimeline order={data} />
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
