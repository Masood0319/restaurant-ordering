import Link from "next/link";
import { CalendarCheck, Search } from "lucide-react";
import { connectDB } from "@/lib/mongodb";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { Button } from "@/components/ui/Button";
import { ReservationAdminActions } from "@/components/admin/ReservationAdminActions";
import { cn, formatDateOnly, formatTime12h, RESERVATION_STATUS_LABELS } from "@/lib/utils";
import Reservation from "@/models/Reservation";

export const dynamic = "force-dynamic";

export const metadata = { title: "Reservations" };

const FILTERS = ["all", "pending", "confirmed", "completed", "no-show", "rejected", "cancelled"];

export default async function AdminReservationsPage({ searchParams }) {
  const params = await searchParams;
  const status = FILTERS.includes(params.status) ? params.status : "all";
  const date = typeof params.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
    ? params.date
    : "";
  const page = Math.max(1, Number(params.page) || 1);
  const limit = 12;

  await connectDB();
  const filter = {};
  if (status !== "all") filter.reservationStatus = status;
  if (date) filter.reservationDate = new Date(`${date}T00:00:00.000Z`);

  const [reservations, total] = await Promise.all([
    Reservation.find(filter)
      .sort({ reservationDate: -1, startTime: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("customer", "fullName email phone")
      .populate("table", "tableNumber capacity section")
      .lean(),
    Reservation.countDocuments(filter),
  ]);

  const pages = Math.max(1, Math.ceil(total / limit));
  const rows = reservations.map((reservation) => ({
    id: String(reservation._id),
    reservationNumber: reservation.reservationNumber,
    reservationDate: reservation.reservationDate.toISOString().slice(0, 10),
    startTime: reservation.startTime,
    endTime: reservation.endTime,
    guestCount: reservation.guestCount,
    contactPhone: reservation.contactPhone,
    specialRequests: reservation.specialRequests || "",
    reservationStatus: reservation.reservationStatus,
    guestName: reservation.customer?.fullName || "Guest",
    guestEmail: reservation.customer?.email || "",
    table: reservation.table
      ? {
          id: String(reservation.table._id),
          tableNumber: reservation.table.tableNumber,
          section: reservation.table.section,
          capacity: reservation.table.capacity,
        }
      : null,
  }));

  return (
    <div>
      <PageHeader
        eyebrow="Service"
        title="Reservation book"
        description={`${total} booking${total === 1 ? "" : "s"} in this view. Approve, reject or move tables — the guest is notified automatically.`}
      />

      <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((option) => {
            const search = new URLSearchParams();
            if (option !== "all") search.set("status", option);
            if (date) search.set("date", date);
            const href = `/admin/reservations${search.toString() ? `?${search.toString()}` : ""}`;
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
                {option === "all" ? "All" : RESERVATION_STATUS_LABELS[option]}
              </Link>
            );
          })}
        </div>

        <form action="/admin/reservations" method="get" className="flex flex-wrap gap-2">
          {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
            <input
              type="date"
              name="date"
              defaultValue={date}
              className="h-10 rounded-xl border border-charcoal-200 bg-white pl-9 pr-3 text-sm"
            />
          </div>
          <Button type="submit" size="sm" variant="outline">
            Filter date
          </Button>
          {date ? (
            <Link
              href={status === "all" ? "/admin/reservations" : `/admin/reservations?status=${status}`}
              className="inline-flex h-10 items-center rounded-xl px-3 text-xs font-medium text-charcoal-500 hover:text-burgundy-700"
            >
              Clear
            </Link>
          ) : null}
        </form>
      </div>

      {rows.length ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-base min-w-[980px]">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>When</th>
                  <th>Guest</th>
                  <th>Party</th>
                  <th>Table</th>
                  <th>Requests</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((reservation) => (
                  <tr key={reservation.id}>
                    <td className="font-medium text-charcoal-800">{reservation.reservationNumber}</td>
                    <td>
                      <p className="font-medium text-charcoal-800">
                        {formatDateOnly(reservation.reservationDate)}
                      </p>
                      <p className="text-[11px] text-charcoal-400">
                        {formatTime12h(reservation.startTime)} – {formatTime12h(reservation.endTime)}
                      </p>
                    </td>
                    <td>
                      <p className="font-medium text-charcoal-800">{reservation.guestName}</p>
                      <p className="text-[11px] text-charcoal-400">
                        {reservation.contactPhone || reservation.guestEmail}
                      </p>
                    </td>
                    <td>{reservation.guestCount}</td>
                    <td>
                      {reservation.table
                        ? `T${reservation.table.tableNumber} · ${reservation.table.section}`
                        : "—"}
                    </td>
                    <td className="max-w-[200px] text-xs text-charcoal-500">
                      {reservation.specialRequests || "—"}
                    </td>
                    <td>
                      <StatusBadge status={reservation.reservationStatus} />
                    </td>
                    <td>
                      <ReservationAdminActions reservation={reservation} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            pages={pages}
            basePath="/admin/reservations"
            searchParams={params}
          />
        </div>
      ) : (
        <EmptyState
          icon={CalendarCheck}
          title="No reservations in this view"
          description="Change the filter, or wait for the next booking request."
        />
      )}
    </div>
  );
}
