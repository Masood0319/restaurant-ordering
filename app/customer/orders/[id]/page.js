import Link from "next/link";
import { notFound } from "next/navigation";
import mongoose from "mongoose";
import { ArrowLeft, MapPin, Phone, ReceiptText } from "lucide-react";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { getPublicSettingsSafe } from "@/lib/settings";
import { canCustomerCancel, serializeOrder } from "@/lib/orders";
import { OrderTimeline } from "@/components/customer/OrderTimeline";
import { CancelOrderButton, ReorderButton } from "@/components/customer/OrderActions";
import { StatusBadge } from "@/components/common/StatusBadge";
import { PageHeader } from "@/components/dashboard/PageHeader";
import {
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  formatCurrency,
  formatDateTime,
} from "@/lib/utils";
import Order from "@/models/Order";

export const dynamic = "force-dynamic";

export default async function CustomerOrderDetailPage({ params }) {
  const [{ id }, user, settings] = await Promise.all([
    params,
    getSession(),
    getPublicSettingsSafe(),
  ]);

  if (!mongoose.isValidObjectId(id)) notFound();

  await connectDB();
  const order = await Order.findOne({ _id: id, customer: user.id }).lean();
  if (!order) notFound();

  const data = serializeOrder(order);

  return (
    <div>
      <Link
        href="/customer/orders"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-charcoal-400 hover:text-burgundy-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All orders
      </Link>

      <PageHeader
        eyebrow={formatDateTime(data.createdAt)}
        title={data.orderNumber}
        description={`${ORDER_TYPE_LABELS[data.orderType]} · ${PAYMENT_METHOD_LABELS[data.paymentMethod]}`}
        actions={
          <>
            <StatusBadge status={data.orderStatus} />
            <StatusBadge status={data.paymentStatus} />
            {canCustomerCancel(data) ? (
              <CancelOrderButton orderId={data.id} orderNumber={data.orderNumber} />
            ) : null}
            <ReorderButton items={data.items} />
          </>
        }
      />

      <OrderTimeline order={data} />

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="card overflow-hidden">
          <div className="border-b border-charcoal-100 px-5 py-4">
            <h2 className="text-base font-semibold text-charcoal-900">Items</h2>
          </div>
          <ul className="divide-y divide-charcoal-100">
            {data.items.map((item) => (
              <li key={item.name} className="flex items-center justify-between gap-3 px-5 py-4">
                <div>
                  <p className="text-sm font-medium text-charcoal-900">{item.name}</p>
                  <p className="text-xs text-charcoal-400">
                    {item.quantity} × {formatCurrency(item.price, settings.currency)}
                  </p>
                </div>
                <p className="font-medium text-charcoal-800">
                  {formatCurrency(item.price * item.quantity, settings.currency)}
                </p>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-charcoal-100 bg-cream-50/60 px-5 py-4 text-sm">
            <div className="flex justify-between text-charcoal-500">
              <dt>Subtotal</dt>
              <dd>{formatCurrency(data.subtotal, settings.currency)}</dd>
            </div>
            <div className="flex justify-between text-charcoal-500">
              <dt>Tax</dt>
              <dd>{formatCurrency(data.tax, settings.currency)}</dd>
            </div>
            <div className="flex justify-between text-charcoal-500">
              <dt>Delivery</dt>
              <dd>{formatCurrency(data.deliveryFee, settings.currency)}</dd>
            </div>
            <div className="flex justify-between border-t border-charcoal-200 pt-2 font-semibold text-charcoal-900">
              <dt>Total</dt>
              <dd>{formatCurrency(data.totalAmount, settings.currency)}</dd>
            </div>
          </dl>
        </section>

        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="text-base font-semibold text-charcoal-900">Delivery details</h2>
            <div className="mt-3 space-y-3 text-sm text-charcoal-600">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                {data.orderType === "delivery" ? (
                  <span>
                    {data.deliveryAddress?.line1}
                    <br />
                    {data.deliveryAddress?.city} {data.deliveryAddress?.postalCode}
                    {data.deliveryAddress?.instructions ? (
                      <span className="mt-1 block text-xs text-charcoal-400">
                        “{data.deliveryAddress.instructions}”
                      </span>
                    ) : null}
                  </span>
                ) : (
                  <span>
                    {settings.addressLine}, {settings.city}
                  </span>
                )}
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-gold-600" /> {data.contactPhone}
              </p>
              {data.specialInstructions ? (
                <div className="rounded-xl bg-cream-50 px-3.5 py-3 text-xs leading-relaxed text-charcoal-500">
                  <span className="font-semibold text-charcoal-700">Kitchen note: </span>
                  {data.specialInstructions}
                </div>
              ) : null}
            </div>
          </section>

          <section className="card p-5">
            <h2 className="text-base font-semibold text-charcoal-900">Need something?</h2>
            <p className="mt-1.5 text-sm text-charcoal-500">
              Call us with your order number and we will help right away.
            </p>
            <a
              href={`tel:${settings.phone}`}
              className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-burgundy-700 hover:underline"
            >
              <Phone className="h-4 w-4" /> {settings.phone}
            </a>
            <Link href="/contact" className="mt-3 block text-xs text-charcoal-400 hover:text-burgundy-700">
              <ReceiptText className="mr-1 inline h-3 w-3" /> Send a message instead
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
