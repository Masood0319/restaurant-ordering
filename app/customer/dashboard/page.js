import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  ReceiptText,
  ShoppingBag,
  Sparkles,
  Wallet,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { getCustomerDashboard } from "@/lib/dashboard";
import { getPublicSettingsSafe } from "@/lib/settings";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ButtonLink } from "@/components/ui/Button";
import { SetupState } from "@/components/common/SetupState";
import {
  formatCurrency,
  formatDateOnly,
  formatDateTime,
  formatTime12h,
  ORDER_TYPE_LABELS,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "My dashboard" };

export default async function CustomerDashboardPage() {
  const user = await getSession();

  let data;
  let settings;
  try {
    [data, settings] = await Promise.all([
      getCustomerDashboard(user.id),
      getPublicSettingsSafe(),
    ]);
  } catch (error) {
    console.error("[customer dashboard]", error.message);
    return <SetupState title="Your dashboard needs a database connection" />;
  }

  const { stats, recentOrders, upcomingReservations, pastReservations } = data;

  return (
    <div>
      <PageHeader
        eyebrow="Your table"
        title={`Welcome back, ${user.fullName.split(" ")[0]}`}
        description="Everything you have ordered, booked and reviewed — in one place."
        actions={
          <>
            <ButtonLink href="/menu" size="sm">
              <ShoppingBag className="h-4 w-4" /> Order food
            </ButtonLink>
            <ButtonLink href="/reservations" size="sm" variant="outline">
              <CalendarCheck className="h-4 w-4" /> Reserve a table
            </ButtonLink>
          </>
        }
      />

      {stats.unreadNotifications > 0 ? (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-gold-200 bg-gold-50/60 px-4 py-3 text-sm text-gold-700">
          <Sparkles className="h-4 w-4" />
          You have {stats.unreadNotifications} new notification
          {stats.unreadNotifications === 1 ? "" : "s"}. Open the bell in the top bar to catch up.
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total orders" value={stats.totalOrders} icon={ReceiptText} hint="All time" />
        <StatCard
          label="Active orders"
          value={stats.activeOrders}
          icon={Clock}
          tone="gold"
          hint="In the kitchen or on the way"
        />
        <StatCard
          label="Total spent"
          value={formatCurrency(stats.totalSpent, settings.currency)}
          icon={Wallet}
          tone="green"
          hint="Completed and dispatched orders"
        />
        <StatCard
          label="Upcoming reservations"
          value={stats.upcomingReservations}
          icon={CalendarCheck}
          tone="blue"
          hint="Pending or confirmed"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-charcoal-100 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-charcoal-900">Recent orders</h2>
              <p className="text-xs text-charcoal-400">Your last five orders and their status</p>
            </div>
            <Link href="/customer/orders" className="link-quiet text-xs">
              View all
            </Link>
          </div>

          {recentOrders.length ? (
            <ul className="divide-y divide-charcoal-100">
              {recentOrders.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/customer/orders/${order.id}`}
                    className="flex flex-wrap items-center gap-3 px-5 py-4 transition hover:bg-cream-50/60"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-charcoal-900">{order.orderNumber}</p>
                        <StatusBadge status={order.orderStatus} />
                      </div>
                      <p className="mt-1 text-xs text-charcoal-400">
                        {formatDateTime(order.createdAt)} · {ORDER_TYPE_LABELS[order.orderType]} ·{" "}
                        {order.items.reduce((sum, item) => sum + item.quantity, 0)} items
                      </p>
                    </div>
                    <p className="font-display text-base text-charcoal-900">
                      {formatCurrency(order.totalAmount, settings.currency)}
                    </p>
                    <ArrowRight className="h-4 w-4 text-charcoal-300" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-5">
              <EmptyState
                icon={ShoppingBag}
                title="No orders yet"
                description="Your first order is a good place to start."
                action={<ButtonLink href="/menu" size="sm">Explore the menu</ButtonLink>}
              />
            </div>
          )}
        </section>

        <div className="space-y-6">
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-charcoal-100 px-5 py-4">
              <h2 className="text-base font-semibold text-charcoal-900">Upcoming reservations</h2>
              <Link href="/customer/reservations" className="link-quiet text-xs">
                Manage
              </Link>
            </div>
            {upcomingReservations.length ? (
              <ul className="divide-y divide-charcoal-100">
                {upcomingReservations.map((reservation) => (
                  <li key={reservation.id} className="px-5 py-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-charcoal-900">
                        {formatDateOnly(reservation.reservationDate)}
                      </p>
                      <StatusBadge status={reservation.reservationStatus} />
                    </div>
                    <p className="mt-1 text-xs text-charcoal-400">
                      {formatTime12h(reservation.startTime)} · {reservation.guestCount} guests
                      {reservation.tableNumber ? ` · Table ${reservation.tableNumber}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="px-5 py-8 text-center">
                <p className="text-sm text-charcoal-500">No upcoming bookings.</p>
                <ButtonLink href="/reservations" size="sm" variant="outline" className="mt-3">
                  Book a table
                </ButtonLink>
              </div>
            )}
          </section>

          <section className="card p-5">
            <h2 className="text-base font-semibold text-charcoal-900">Quick actions</h2>
            <div className="mt-3 grid gap-2">
              {[
                { href: "/menu", label: "Order your usual", icon: ShoppingBag },
                { href: "/customer/reservations", label: "Change a booking", icon: CalendarCheck },
                { href: "/customer/profile", label: "Update contact details", icon: Sparkles },
              ].map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="flex items-center gap-2.5 rounded-xl border border-charcoal-100 px-3.5 py-2.5 text-sm text-charcoal-600 transition hover:border-burgundy-200 hover:bg-cream-50"
                >
                  <action.icon className="h-4 w-4 text-burgundy-600" />
                  {action.label}
                  <ArrowRight className="ml-auto h-3.5 w-3.5 text-charcoal-300" />
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>

      {pastReservations.length ? (
        <section className="card mt-6 overflow-hidden">
          <div className="border-b border-charcoal-100 px-5 py-4">
            <h2 className="text-base font-semibold text-charcoal-900">Recent visits</h2>
          </div>
          <ul className="divide-y divide-charcoal-100">
            {pastReservations.map((reservation) => (
              <li key={reservation.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                <p className="text-sm text-charcoal-700">{formatDateOnly(reservation.reservationDate)}</p>
                <p className="text-xs text-charcoal-400">
                  {formatTime12h(reservation.startTime)} · {reservation.guestCount} guests
                </p>
                <span className="ml-auto">
                  <StatusBadge status={reservation.reservationStatus} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
