import Link from "next/link";
import { notFound } from "next/navigation";
import mongoose from "mongoose";
import { ArrowLeft, MapPin, Phone, StickyNote, Utensils } from "lucide-react";
import { connectDB } from "@/lib/mongodb";
import { getPublicSettingsSafe } from "@/lib/settings";
import { serializeOrder } from "@/lib/orders";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { OrderStatusPanel } from "@/components/staff/OrderStatusPanel";
import { OrderTimeline } from "@/components/customer/OrderTimeline";
import { PrintButton } from "@/components/admin/PrintButton";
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

export default async function AdminOrderDetailPage({ params }) {
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) notFound();

  const settings = await getPublicSettingsSafe();
  await connectDB();
  const order = await Order.findById(id).populate("customer", "fullName email phone").lean();
  if (!order) notFound();

  const data = serializeOrder(order);
  const currency = settings.currency;

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/admin/orders"
        className="no-print mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-charcoal-500 hover:text-burgundy-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to orders
      </Link>

      <div className="no-print">
        <PageHeader
          eyebrow={ORDER_TYPE_LABELS[data.orderType]}
          title={data.orderNumber}
          description={`Placed ${formatDateTime(data.createdAt)} · ${ORDER_STATUS_LABELS[data.orderStatus]}`}
          actions={
            <>
              <PrintButton />
              <StatusBadge status={data.paymentStatus} />
            </>
          }
        />
      </div>

      <article className="print-sheet card overflow-hidden">
        <header className="border-b border-charcoal-100 px-6 py-5 text-center">
          <p className="font-display text-2xl text-burgundy-700">{settings.restaurantName}</p>
          <p className="mt-1 text-xs text-charcoal-500">
            {settings.addressLine} · {settings.city}
          </p>
          <p className="text-xs text-charcoal-500">
            {settings.phone} · {settings.email}
          </p>
        </header>

        <div className="grid gap-4 border-b border-charcoal-100 px-6 py-5 sm:grid-cols-2">
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-400">Order</p>
            <p className="mt-1 font-semibold text-charcoal-900">{data.orderNumber}</p>
            <p className="text-xs text-charcoal-500">{formatDateTime(data.createdAt)}</p>
            <p className="text-xs text-charcoal-500">{ORDER_TYPE_LABELS[data.orderType]}</p>
          </div>
          <div className="sm:text-right">
            <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-400">Customer</p>
            <p className="mt-1 font-semibold text-charcoal-900">
              {data.customer?.fullName || "Guest"}
            </p>
            <p className="text-xs text-charcoal-500">{data.contactPhone}</p>
            {data.customer?.email ? (
              <p className="text-xs text-charcoal-500">{data.customer.email}</p>
            ) : null}
          </div>
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-charcoal-100 bg-charcoal-50/60 text-left text-[10px] uppercase tracking-wider text-charcoal-500">
              <th className="px-6 py-2.5">Item</th>
              <th className="px-2 py-2.5 text-center">Qty</th>
              <th className="px-2 py-2.5 text-right">Price</th>
              <th className="px-6 py-2.5 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item) => (
              <tr key={`${item.menuItem}-${item.name}`} className="border-b border-charcoal-50">
                <td className="px-6 py-2.5 text-charcoal-800">{item.name}</td>
                <td className="px-2 py-2.5 text-center text-charcoal-500">{item.quantity}</td>
                <td className="px-2 py-2.5 text-right text-charcoal-500">
                  {formatCurrency(item.price, currency)}
                </td>
                <td className="px-6 py-2.5 text-right font-medium text-charcoal-800">
                  {formatCurrency(item.price * item.quantity, currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="space-y-1.5 px-6 py-4 text-sm">
          <div className="flex justify-between text-charcoal-500">
            <dt>Subtotal</dt>
            <dd>{formatCurrency(data.subtotal, currency)}</dd>
          </div>
          <div className="flex justify-between text-charcoal-500">
            <dt>Tax</dt>
            <dd>{formatCurrency(data.tax, currency)}</dd>
          </div>
          <div className="flex justify-between text-charcoal-500">
            <dt>Delivery</dt>
            <dd>{formatCurrency(data.deliveryFee, currency)}</dd>
          </div>
          <div className="flex justify-between border-t border-charcoal-100 pt-2 text-base font-semibold text-charcoal-900">
            <dt>Total</dt>
            <dd>{formatCurrency(data.totalAmount, currency)}</dd>
          </div>
        </dl>

        <footer className="border-t border-charcoal-100 bg-cream-50/50 px-6 py-4 text-xs text-charcoal-500">
          <p>
            Payment: {PAYMENT_METHOD_LABELS[data.paymentMethod] || data.paymentMethod} ·{" "}
            {data.paymentStatus}
          </p>
          {data.orderType === "delivery" ? (
            <p className="mt-1 flex gap-1.5">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {data.deliveryAddress?.line1}
              {data.deliveryAddress?.city ? `, ${data.deliveryAddress.city}` : ""}{" "}
              {data.deliveryAddress?.postalCode || ""}
            </p>
          ) : null}
          {data.specialInstructions ? (
            <p className="mt-1 flex gap-1.5">
              <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {data.specialInstructions}
            </p>
          ) : null}
          <p className="mt-3 text-center text-[10px] uppercase tracking-[0.2em] text-charcoal-400">
            Thank you for dining with us
          </p>
        </footer>
      </article>

      <section className="no-print card mt-6 p-5">
        <h2 className="text-base font-semibold text-charcoal-900">Change status</h2>
        <p className="mt-1 text-xs text-charcoal-400">
          Transitions are validated on the server, and the customer is notified of every change.
        </p>
        <div className="mt-4">
          <OrderStatusPanel
            orderId={data.id}
            orderNumber={data.orderNumber}
            status={data.orderStatus}
            size="md"
          />
        </div>
        <div className="mt-5 grid gap-4 border-t border-charcoal-100 pt-4 sm:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-charcoal-400">
              Payment
            </h3>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-charcoal-700">
              <Phone className="h-3.5 w-3.5 text-charcoal-400" />
              {PAYMENT_METHOD_LABELS[data.paymentMethod] || data.paymentMethod} ·{" "}
              {data.paymentStatus}
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-charcoal-400">
              Items
            </h3>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-charcoal-700">
              <Utensils className="h-3.5 w-3.5 text-charcoal-400" />
              {data.items.reduce((sum, item) => sum + item.quantity, 0)} plates
            </p>
          </div>
        </div>
      </section>

      <section className="no-print card mt-6 p-5">
        <h2 className="text-base font-semibold text-charcoal-900">Timeline</h2>
        <div className="mt-4">
          <OrderTimeline order={data} />
        </div>
      </section>
    </div>
  );
}
