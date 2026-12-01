import Link from "next/link";
import { ReceiptText, Search } from "lucide-react";
import { connectDB } from "@/lib/mongodb";
import { getPublicSettingsSafe } from "@/lib/settings";
import { serializeOrder } from "@/lib/orders";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { Button } from "@/components/ui/Button";
import {
  cn,
  formatCurrency,
  formatDateTime,
  ORDER_STATUS_LABELS,
  ORDER_TYPE_LABELS,
} from "@/lib/utils";
import Order from "@/models/Order";
import User from "@/models/User";

export const dynamic = "force-dynamic";

export const metadata = { title: "Orders" };

const FILTERS = [
  "all",
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "out_for_delivery",
  "completed",
  "cancelled",
];

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export default async function AdminOrdersPage({ searchParams }) {
  const [params, settings] = await Promise.all([searchParams, getPublicSettingsSafe()]);
  const status = FILTERS.includes(params.status) ? params.status : "all";
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const page = Math.max(1, Number(params.page) || 1);
  const limit = 15;

  await connectDB();
  const filter = {};
  if (status !== "all") filter.orderStatus = status;
  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    const customers = await User.find({ $or: [{ fullName: regex }, { email: regex }] })
      .select("_id")
      .limit(50)
      .lean();
    filter.$or = [
      { orderNumber: regex },
      ...(customers.length ? [{ customer: { $in: customers.map((entry) => entry._id) } }] : []),
    ];
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("customer", "fullName email phone")
      .lean(),
    Order.countDocuments(filter),
  ]);

  const serialized = orders.map(serializeOrder);
  const pages = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      <PageHeader
        eyebrow="Service"
        title="Orders"
        description={`${total} order${total === 1 ? "" : "s"} matching this view. Open an order to change its status or print a receipt.`}
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((option) => {
            const search = new URLSearchParams();
            if (option !== "all") search.set("status", option);
            if (q) search.set("q", q);
            const href = `/admin/orders${search.toString() ? `?${search.toString()}` : ""}`;
            return (
              <Link
                key={option}
                href={href}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium transition",
                  status === option
                    ? "border-burgundy-600 bg-burgundy-600 text-cream-100"
                    : "border-charcoal-200 bg-white text-charcoal-600 hover:border-burgundy-200"
                )}
              >
                {option === "all" ? "All" : ORDER_STATUS_LABELS[option]}
              </Link>
            );
          })}
        </div>

        <form action="/admin/orders" method="get" className="flex gap-2">
          {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Order number or customer"
              className="h-10 w-full rounded-xl border border-charcoal-200 bg-white pl-9 pr-3 text-sm sm:w-64"
            />
          </div>
          <Button type="submit" size="sm" variant="outline">
            Search
          </Button>
        </form>
      </div>

      {serialized.length ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-base min-w-[820px]">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Type</th>
                  <th>Placed</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {serialized.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-semibold text-burgundy-700 hover:underline"
                      >
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td>
                      <p className="font-medium text-charcoal-800">
                        {order.customer?.fullName || "Guest"}
                      </p>
                      <p className="text-[11px] text-charcoal-400">{order.contactPhone}</p>
                    </td>
                    <td className="text-xs text-charcoal-500">
                      {ORDER_TYPE_LABELS[order.orderType]}
                    </td>
                    <td className="text-xs text-charcoal-500">{formatDateTime(order.createdAt)}</td>
                    <td>
                      <StatusBadge status={order.orderStatus} />
                    </td>
                    <td>
                      <StatusBadge status={order.paymentStatus} />
                    </td>
                    <td className="text-right font-semibold text-charcoal-900">
                      {formatCurrency(order.totalAmount, settings.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pages={pages} basePath="/admin/orders" searchParams={params} />
        </div>
      ) : (
        <EmptyState
          icon={ReceiptText}
          title="No orders found"
          description="Try a different status or search term."
        />
      )}
    </div>
  );
}
