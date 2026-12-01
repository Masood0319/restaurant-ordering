import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { getPublicSettingsSafe } from "@/lib/settings";
import { serializeOrder } from "@/lib/orders";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ButtonLink } from "@/components/ui/Button";
import { Pagination } from "@/components/common/Pagination";
import { cn, formatCurrency, formatDateTime, ORDER_STATUS_LABELS } from "@/lib/utils";
import Order from "@/models/Order";

export const dynamic = "force-dynamic";

export const metadata = { title: "My orders" };

const FILTERS = ["all", "pending", "confirmed", "preparing", "ready", "out_for_delivery", "completed", "cancelled"];

export default async function CustomerOrdersPage({ searchParams }) {
  const [user, params, settings] = await Promise.all([
    getSession(),
    searchParams,
    getPublicSettingsSafe(),
  ]);

  const status = FILTERS.includes(params.status) ? params.status : "all";
  const page = Math.max(1, Number(params.page) || 1);
  const limit = 8;

  await connectDB();
  const filter = { customer: user.id };
  if (status !== "all") filter.orderStatus = status;

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Order.countDocuments(filter),
  ]);

  const serialized = orders.map(serializeOrder);
  const pages = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      <PageHeader
        eyebrow="Order history"
        title="My orders"
        description="Track active orders and revisit previous ones. Every total is calculated from live menu prices."
        actions={
          <ButtonLink href="/menu" size="sm">
            <ReceiptText className="h-4 w-4" /> New order
          </ButtonLink>
        }
      />

      <div className="mb-5 flex flex-wrap gap-1.5">
        {FILTERS.map((option) => {
          const href = option === "all" ? "/customer/orders" : `/customer/orders?status=${option}`;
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
              {option === "all" ? "All orders" : ORDER_STATUS_LABELS[option]}
            </Link>
          );
        })}
      </div>

      {serialized.length ? (
        <div className="card overflow-hidden">
          <ul className="divide-y divide-charcoal-100">
            {serialized.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/customer/orders/${order.id}`}
                  className="block px-5 py-5 transition hover:bg-cream-50/60"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-charcoal-900">{order.orderNumber}</p>
                        <StatusBadge status={order.orderStatus} />
                        <StatusBadge status={order.paymentStatus} />
                      </div>
                      <p className="mt-1 text-xs text-charcoal-400">
                        {formatDateTime(order.createdAt)} · {order.items.length} line
                        {order.items.length === 1 ? "" : "s"} ·{" "}
                        {order.items.reduce((sum, item) => sum + item.quantity, 0)} items
                      </p>
                      <p className="mt-2 line-clamp-1 text-xs text-charcoal-500">
                        {order.items.map((item) => `${item.quantity}× ${item.name}`).join(" · ")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-lg text-charcoal-900">
                        {formatCurrency(order.totalAmount, settings.currency)}
                      </p>
                      <p className="text-[11px] uppercase tracking-wider text-charcoal-400">
                        {order.orderType.replace("-", " ")}
                      </p>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination page={page} pages={pages} basePath="/customer/orders" searchParams={params} />
        </div>
      ) : (
        <EmptyState
          icon={ReceiptText}
          title={status === "all" ? "No orders yet" : `No ${ORDER_STATUS_LABELS[status].toLowerCase()} orders`}
          description="Orders you place online will appear here with live status updates."
          action={<ButtonLink href="/menu">Explore the menu</ButtonLink>}
        />
      )}
    </div>
  );
}
