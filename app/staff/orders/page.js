import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { getPublicSettingsSafe } from "@/lib/settings";
import { serializeOrder } from "@/lib/orders";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { OrderStatusPanel } from "@/components/staff/OrderStatusPanel";
import {
  cn,
  formatCurrency,
  formatDateTime,
  ORDER_STATUS_LABELS,
  ORDER_TYPE_LABELS,
} from "@/lib/utils";
import Order from "@/models/Order";

export const dynamic = "force-dynamic";

export const metadata = { title: "Live orders" };

const FILTERS = ["active", "pending", "confirmed", "preparing", "ready", "out_for_delivery", "completed", "cancelled"];

export default async function StaffOrdersPage({ searchParams }) {
  const [user, params, settings] = await Promise.all([
    getSession(),
    searchParams,
    getPublicSettingsSafe(),
  ]);

  const status = FILTERS.includes(params.status) ? params.status : "active";

  await connectDB();
  const filter =
    status === "active"
      ? { orderStatus: { $in: ["pending", "confirmed", "preparing", "ready", "out_for_delivery"] } }
      : { orderStatus: status };

  const orders = await Order.find(filter)
    .sort({ createdAt: 1 })
    .limit(60)
    .populate("customer", "fullName email phone")
    .lean();

  const serialized = orders.map(serializeOrder);
  const currency = settings.currency;

  return (
    <div>
      <PageHeader
        eyebrow={`${user.role} workspace`}
        title="Live orders"
        description="Oldest first, so the kitchen always works the queue in order. Advancing a status notifies the customer."
      />

      <div className="mb-5 flex flex-wrap gap-1.5">
        {FILTERS.map((option) => {
          const href = option === "active" ? "/staff/orders" : `/staff/orders?status=${option}`;
          const active = status === option;
          return (
            <Link
              key={option}
              href={href}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition",
                active
                  ? "border-burgundy-600 bg-burgundy-600 text-cream-100"
                  : "border-charcoal-200 bg-white text-charcoal-600 hover:border-burgundy-200"
              )}
            >
              {option === "active" ? "Active queue" : ORDER_STATUS_LABELS[option]}
            </Link>
          );
        })}
      </div>

      {serialized.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {serialized.map((order) => (
            <article key={order.id} className="card overflow-hidden">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-charcoal-100 px-5 py-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/staff/orders/${order.id}`}
                      className="font-semibold text-charcoal-900 hover:text-burgundy-700"
                    >
                      {order.orderNumber}
                    </Link>
                    <StatusBadge status={order.orderStatus} />
                    <StatusBadge status={order.paymentStatus} />
                  </div>
                  <p className="mt-1 text-xs text-charcoal-400">
                    {formatDateTime(order.createdAt)} · {ORDER_TYPE_LABELS[order.orderType]} ·{" "}
                    {order.customer?.fullName || "Guest"}
                  </p>
                </div>
                <p className="font-display text-lg text-charcoal-900">
                  {formatCurrency(order.totalAmount, currency)}
                </p>
              </div>

              <ul className="space-y-1.5 px-5 py-4 text-sm">
                {order.items.map((item) => (
                  <li key={`${item.menuItem}-${item.name}`} className="flex justify-between gap-3">
                    <span className="text-charcoal-700">
                      <span className="font-semibold text-burgundy-700">{item.quantity}×</span>{" "}
                      {item.name}
                    </span>
                    <span className="text-charcoal-400">
                      {formatCurrency(item.price * item.quantity, currency)}
                    </span>
                  </li>
                ))}
              </ul>

              {order.specialInstructions ? (
                <p className="mx-5 mb-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  Note: {order.specialInstructions}
                </p>
              ) : null}

              <div className="border-t border-charcoal-100 bg-cream-50/50 px-5 py-3.5">
                <OrderStatusPanel
                  orderId={order.id}
                  orderNumber={order.orderNumber}
                  status={order.orderStatus}
                />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={ReceiptText}
          title="Nothing in this queue"
          description="New orders appear here the moment a guest checks out."
        />
      )}
    </div>
  );
}
