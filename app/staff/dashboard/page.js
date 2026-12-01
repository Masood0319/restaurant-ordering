import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  ChefHat,
  ClipboardList,
  Clock,
  LayoutGrid,
  ReceiptText,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { getStaffDashboard } from "@/lib/dashboard";
import { getPublicSettingsSafe } from "@/lib/settings";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ButtonLink } from "@/components/ui/Button";
import { SetupState } from "@/components/common/SetupState";
import { Card, CardHeader } from "@/components/ui/Card";
import { TimeAgo } from "@/components/staff/TimeAgo";
import { formatCurrency, formatTime12h, ORDER_TYPE_LABELS } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Staff dashboard" };

export default async function StaffDashboardPage() {
  const [user, settings] = await Promise.all([getSession(), getPublicSettingsSafe()]);

  let data;
  try {
    data = await getStaffDashboard();
  } catch (error) {
    console.error("[staff dashboard]", error.message);
    return <SetupState title="The service board needs a database connection" />;
  }

  const { stats, incomingOrders, todayReservations, upcomingReservations, tables } = data;

  return (
    <div>
      <PageHeader
        eyebrow="Service now"
        title={`Good service, ${user.fullName.split(" ")[0]}`}
        description="The queue, today's bookings and the room — refreshed every time you open this page."
        actions={
          <>
            <ButtonLink href="/staff/orders" size="sm">
              <ReceiptText className="h-4 w-4" /> Live orders
            </ButtonLink>
            <ButtonLink href="/staff/tables" size="sm" variant="outline">
              <LayoutGrid className="h-4 w-4" /> Floor plan
            </ButtonLink>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Incoming orders"
          value={stats.incomingOrders}
          icon={ClipboardList}
          hint="Pending and confirmed"
        />
        <StatCard
          label="In the kitchen"
          value={stats.preparingOrders}
          icon={ChefHat}
          tone="gold"
          hint="Currently preparing"
        />
        <StatCard
          label="Ready to hand over"
          value={stats.readyOrders}
          icon={Clock}
          tone="green"
          hint="Waiting for pickup or a driver"
        />
        <StatCard
          label="Bookings today"
          value={stats.todayReservations}
          icon={CalendarCheck}
          tone="blue"
          hint={`${stats.availableTables}/${stats.totalTables} tables free`}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader
            title="Incoming queue"
            description="Oldest first — confirm and start cooking in order."
            action={
              <Link href="/staff/orders" className="link-quiet text-xs">
                Open queue
              </Link>
            }
          />
          {incomingOrders.length ? (
            <ul className="divide-y divide-charcoal-100">
              {incomingOrders.map((order) => (
                <li key={order.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/staff/orders/${order.id}`}
                        className="text-sm font-semibold text-charcoal-900 hover:text-burgundy-700"
                      >
                        {order.orderNumber}
                      </Link>
                      <StatusBadge status={order.orderStatus} />
                    </div>
                    <p className="mt-1 text-xs text-charcoal-400">
                      {order.customerName} · {ORDER_TYPE_LABELS[order.orderType]} · {order.itemCount}{" "}
                      items · <TimeAgo value={order.createdAt} />
                    </p>
                  </div>
                  <p className="font-display text-base text-charcoal-900">
                    {formatCurrency(order.totalAmount, settings.currency)}
                  </p>
                  <ArrowRight className="h-4 w-4 text-charcoal-300" />
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-5">
              <EmptyState
                icon={ClipboardList}
                title="Queue is clear"
                description="No orders are waiting to be confirmed right now."
              />
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card className="overflow-hidden">
            <CardHeader
              title="Today's bookings"
              description="Arrivals in time order."
              action={
                <Link href="/staff/reservations" className="link-quiet text-xs">
                  Full book
                </Link>
              }
            />
            {todayReservations.length ? (
              <ul className="divide-y divide-charcoal-100">
                {todayReservations.map((reservation) => (
                  <li key={reservation.id} className="px-5 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-charcoal-900">
                        {formatTime12h(reservation.startTime)} · {reservation.guestName}
                      </p>
                      <StatusBadge status={reservation.reservationStatus} />
                    </div>
                    <p className="mt-0.5 text-xs text-charcoal-400">
                      {reservation.guestCount} guests · Table {reservation.tableNumber}
                      {reservation.section ? ` · ${reservation.section}` : ""}
                    </p>
                    {reservation.specialRequests ? (
                      <p className="mt-1 text-[11px] text-amber-700">{reservation.specialRequests}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-8 text-center text-sm text-charcoal-500">
                No bookings on the book for today.
              </p>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-charcoal-900">Room snapshot</h2>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-emerald-50 py-2.5">
                <p className="font-display text-lg text-emerald-700">{stats.availableTables}</p>
                <p className="text-[10px] uppercase tracking-wider text-emerald-600">Free</p>
              </div>
              <div className="rounded-xl bg-burgundy-50 py-2.5">
                <p className="font-display text-lg text-burgundy-700">{stats.occupiedTables}</p>
                <p className="text-[10px] uppercase tracking-wider text-burgundy-600">Seated</p>
              </div>
              <div className="rounded-xl bg-charcoal-50 py-2.5">
                <p className="font-display text-lg text-charcoal-700">{stats.totalTables}</p>
                <p className="text-[10px] uppercase tracking-wider text-charcoal-500">Total</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {tables.slice(0, 12).map((table) => (
                <span
                  key={table.id}
                  title={table.section}
                  className={`inline-flex h-7 w-9 items-center justify-center rounded-md text-[11px] font-semibold ${
                    table.status === "available"
                      ? "bg-emerald-100 text-emerald-700"
                      : table.status === "occupied"
                        ? "bg-burgundy-100 text-burgundy-700"
                        : table.status === "reserved"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-sky-100 text-sky-700"
                  }`}
                >
                  {table.tableNumber}
                </span>
              ))}
            </div>
            <Link href="/staff/tables" className="link-quiet mt-4 inline-block text-xs">
              Update the floor plan →
            </Link>
          </Card>

          {upcomingReservations.length ? (
            <Card className="overflow-hidden">
              <CardHeader title="Coming up" description="Next bookings after today." />
              <ul className="divide-y divide-charcoal-100">
                {upcomingReservations.slice(0, 4).map((reservation) => (
                  <li key={reservation.id} className="flex items-center gap-2 px-5 py-3">
                    <p className="text-xs text-charcoal-700">
                      {reservation.reservationDate} · {formatTime12h(reservation.startTime)}
                    </p>
                    <p className="ml-auto text-xs text-charcoal-400">
                      {reservation.guestCount} guests
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
