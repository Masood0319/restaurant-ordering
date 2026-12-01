import Link from "next/link";
import {
  BarChart3,
  CalendarCheck,
  CircleDollarSign,
  ClipboardList,
  LayoutGrid,
  Star,
  TrendingUp,
  Users,
} from "lucide-react";
import { getAdminDashboard } from "@/lib/dashboard";
import { getPublicSettingsSafe } from "@/lib/settings";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ButtonLink } from "@/components/ui/Button";
import { SetupState } from "@/components/common/SetupState";
import { Card, CardHeader } from "@/components/ui/Card";
import {
  OrderStatusChart,
  OrdersBarChart,
  PopularItemsChart,
  RevenueAreaChart,
} from "@/components/dashboard/Charts";
import { formatCurrency, formatDateOnly, formatTime12h, ORDER_TYPE_LABELS } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Admin dashboard" };

export default async function AdminDashboardPage() {
  const settings = await getPublicSettingsSafe();

  let data;
  try {
    data = await getAdminDashboard({ days: 30 });
  } catch (error) {
    console.error("[admin dashboard]", error.message);
    return <SetupState title="The dashboard needs a database connection" />;
  }

  const { stats, revenueDaily, orderStatusBreakdown, popularItems, reservationTrend, recentOrders, upcomingReservations, reviews } =
    data;
  const currency = settings.currency;

  return (
    <div>
      <PageHeader
        eyebrow="Overview"
        title="Restaurant performance"
        description="Revenue, orders and bookings across the restaurant. Totals exclude cancelled orders."
        actions={
          <>
            <ButtonLink href="/admin/reports" size="sm" variant="outline">
              <BarChart3 className="h-4 w-4" /> Reports
            </ButtonLink>
            <ButtonLink href="/admin/orders" size="sm">
              <ClipboardList className="h-4 w-4" /> Orders
            </ButtonLink>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Revenue"
          value={formatCurrency(stats.totalRevenue, currency)}
          icon={CircleDollarSign}
          hint={`${formatCurrency(stats.paidRevenue, currency)} collected`}
        />
        <StatCard
          label="Orders"
          value={stats.totalOrders}
          icon={ClipboardList}
          tone="gold"
          hint={`${stats.activeOrders} active · ${stats.pendingOrders} pending`}
        />
        <StatCard
          label="Customers"
          value={stats.customers}
          icon={Users}
          tone="blue"
          hint={`${stats.completedOrders} orders completed`}
        />
        <StatCard
          label="Reservations"
          value={stats.totalReservations}
          icon={CalendarCheck}
          tone="green"
          hint={`${stats.pendingReservations} awaiting approval`}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader
            eyebrow="Last 30 days"
            title="Revenue trend"
            description="Daily revenue from every non-cancelled order."
            action={<TrendingUp className="h-4 w-4 text-charcoal-300" />}
          />
          <div className="p-4">
            <RevenueAreaChart data={revenueDaily} />
          </div>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader eyebrow="Last 30 days" title="Order volume" />
          <div className="p-4">
            <OrdersBarChart data={revenueDaily} />
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader title="Most popular dishes" description="By quantity sold across all orders." />
          <div className="p-4">
            {popularItems.length ? (
              <PopularItemsChart data={popularItems} />
            ) : (
              <p className="px-2 py-10 text-center text-sm text-charcoal-500">
                No sales yet — popular dishes appear once orders are placed.
              </p>
            )}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader title="Order statuses" description="All orders by current status." />
          <div className="p-4">
            {orderStatusBreakdown.length ? (
              <OrderStatusChart data={orderStatusBreakdown} />
            ) : (
              <p className="px-2 py-10 text-center text-sm text-charcoal-500">No orders yet.</p>
            )}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader
            title="Recent orders"
            action={
              <Link href="/admin/orders" className="link-quiet text-xs">
                View all
              </Link>
            }
          />
          <div className="overflow-x-auto">
            <table className="table-base min-w-[620px]">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-medium text-burgundy-700 hover:underline"
                      >
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td>{order.customerName}</td>
                    <td className="text-xs text-charcoal-400">
                      {ORDER_TYPE_LABELS[order.orderType]}
                    </td>
                    <td>
                      <StatusBadge status={order.orderStatus} />
                    </td>
                    <td className="text-right font-semibold">
                      {formatCurrency(order.totalAmount, currency)}
                    </td>
                  </tr>
                ))}
                {!recentOrders.length ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-charcoal-400">
                      No orders yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="overflow-hidden">
            <CardHeader
              title="Upcoming reservations"
              action={
                <Link href="/admin/reservations" className="link-quiet text-xs">
                  Manage
                </Link>
              }
            />
            {upcomingReservations.length ? (
              <ul className="divide-y divide-charcoal-100">
                {upcomingReservations.map((reservation) => (
                  <li key={reservation.id} className="px-5 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-charcoal-900">
                        {formatDateOnly(reservation.reservationDate)} ·{" "}
                        {formatTime12h(reservation.startTime)}
                      </p>
                      <StatusBadge status={reservation.reservationStatus} />
                    </div>
                    <p className="mt-0.5 text-xs text-charcoal-400">
                      {reservation.guestName} · {reservation.guestCount} guests · Table{" "}
                      {reservation.tableNumber}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-8 text-center text-sm text-charcoal-500">
                No upcoming bookings.
              </p>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-charcoal-900">
              <Star className="h-4 w-4 text-gold-500" /> Recent reviews
            </h2>
            {reviews.length ? (
              <ul className="mt-3 space-y-3">
                {reviews.slice(0, 3).map((review) => (
                  <li key={review.id} className="rounded-xl border border-charcoal-100 p-3">
                    <p className="text-[11px] font-semibold text-gold-600">
                      {"★".repeat(review.rating)}
                      <span className="text-charcoal-200">{"★".repeat(5 - review.rating)}</span>
                    </p>
                    <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-charcoal-600">
                      {review.comment}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-charcoal-400">No reviews yet.</p>
            )}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-cream-50 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-charcoal-400">Tables free</p>
                <p className="font-display text-lg text-charcoal-900">{stats.availableTables}</p>
              </div>
              <div className="rounded-xl bg-cream-50 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-charcoal-400">Confirmed</p>
                <p className="font-display text-lg text-charcoal-900">
                  {stats.confirmedReservations}
                </p>
              </div>
            </div>
            <Link href="/admin/tables" className="link-quiet mt-3 inline-block text-xs">
              Manage the room →
            </Link>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-charcoal-900">
              <LayoutGrid className="h-4 w-4 text-charcoal-400" /> Reservation trend
            </h2>
            <p className="mt-1 text-[11px] text-charcoal-400">
              {reservationTrend.reduce((sum, day) => sum + day.guests, 0)} guests over the last 14
              days.
            </p>
            <div className="mt-3 space-y-1.5">
              {reservationTrend.slice(-6).map((day) => (
                <div key={day.date} className="flex items-center gap-2 text-xs">
                  <span className="w-16 text-charcoal-400">{day.date.slice(5)}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-charcoal-100">
                    <span
                      className="block h-full rounded-full bg-burgundy-500"
                      style={{
                        width: `${Math.min(
                          100,
                          (day.guests /
                            Math.max(...reservationTrend.map((entry) => entry.guests), 1)) *
                            100
                        )}%`,
                      }}
                    />
                  </span>
                  <span className="w-8 text-right text-charcoal-500">{day.guests}</span>
                </div>
              ))}
              {!reservationTrend.length ? (
                <p className="text-xs text-charcoal-400">No reservations in this window.</p>
              ) : null}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
