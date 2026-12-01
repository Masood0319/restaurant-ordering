import { CalendarCheck, Users } from "lucide-react";
import { connectDB } from "@/lib/mongodb";
import { getPublicSettingsSafe } from "@/lib/settings";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import { Card, CardHeader } from "@/components/ui/Card";
import { formatDateOnly, formatTime12h, todayKey } from "@/lib/utils";
import Reservation from "@/models/Reservation";

export const dynamic = "force-dynamic";

export const metadata = { title: "Reservation book" };

export default async function StaffReservationsPage() {
  const settings = await getPublicSettingsSafe();
  const today = todayKey();

  await connectDB();
  const reservations = await Reservation.find({
    reservationDate: { $gte: new Date(`${today}T00:00:00.000Z`) },
    reservationStatus: { $in: ["pending", "confirmed"] },
  })
    .sort({ reservationDate: 1, startTime: 1 })
    .limit(80)
    .populate("customer", "fullName phone email")
    .populate("table", "tableNumber capacity section")
    .lean();

  const groups = new Map();
  for (const reservation of reservations) {
    const key = reservation.reservationDate.toISOString().slice(0, 10);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(reservation);
  }

  const todayCount = groups.get(today)?.length || 0;
  const todayGuests =
    groups.get(today)?.reduce((sum, reservation) => sum + reservation.guestCount, 0) || 0;
  const pending = reservations.filter(
    (reservation) => reservation.reservationStatus === "pending"
  ).length;

  return (
    <div>
      <PageHeader
        eyebrow="Front of house"
        title="Reservation book"
        description="Live bookings from today onward. Confirmations and edits are handled by a manager or administrator."
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Bookings today" value={todayCount} icon={CalendarCheck} />
        <StatCard label="Guests today" value={todayGuests} icon={Users} tone="gold" />
        <StatCard label="Awaiting approval" value={pending} icon={CalendarCheck} tone="blue" />
      </div>

      <div className="space-y-6">
        {[...groups.entries()].map(([dateKey, list]) => (
          <Card key={dateKey} className="overflow-hidden">
            <CardHeader
              title={dateKey === today ? `Today · ${formatDateOnly(dateKey)}` : formatDateOnly(dateKey)}
              description={`${list.length} booking${list.length === 1 ? "" : "s"} · ${list.reduce(
                (sum, reservation) => sum + reservation.guestCount,
                0
              )} guests`}
            />
            <div className="overflow-x-auto">
              <table className="table-base min-w-[720px]">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Guest</th>
                    <th>Party</th>
                    <th>Table</th>
                    <th>Requests</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((reservation) => (
                    <tr key={String(reservation._id)}>
                      <td className="font-medium text-charcoal-800">
                        {formatTime12h(reservation.startTime)}
                        <span className="ml-1 text-[11px] text-charcoal-400">
                          – {formatTime12h(reservation.endTime)}
                        </span>
                      </td>
                      <td>
                        <p className="font-medium text-charcoal-800">
                          {reservation.customer?.fullName || "Guest"}
                        </p>
                        <p className="text-[11px] text-charcoal-400">
                          {reservation.customer?.phone || reservation.contactPhone}
                        </p>
                      </td>
                      <td>{reservation.guestCount}</td>
                      <td>
                        {reservation.table
                          ? `T${reservation.table.tableNumber} · ${reservation.table.section}`
                          : "—"}
                      </td>
                      <td className="max-w-[220px] text-xs text-charcoal-500">
                        {reservation.specialRequests || "—"}
                      </td>
                      <td>
                        <StatusBadge status={reservation.reservationStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ))}

        {!reservations.length ? (
          <EmptyState
            icon={CalendarCheck}
            title="No upcoming bookings"
            description={`Bookings will appear here as guests reserve tables. Call ${settings.phone} for same-day requests.`}
          />
        ) : null}
      </div>
    </div>
  );
}
