import { CalendarCheck, CalendarDays, Clock, Users } from "lucide-react";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { getPublicSettingsSafe } from "@/lib/settings";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { CancelReservationButton } from "@/components/reservations/CancelReservationButton";
import { ModifyReservationDialog } from "@/components/reservations/ModifyReservationDialog";
import { formatDateOnly, formatTime12h, todayKey } from "@/lib/utils";
import Reservation from "@/models/Reservation";

export const dynamic = "force-dynamic";

export const metadata = { title: "My reservations" };

function toBooking(reservation) {
  return {
    id: String(reservation._id),
    reservationNumber: reservation.reservationNumber,
    reservationDate: reservation.reservationDate.toISOString().slice(0, 10),
    startTime: reservation.startTime,
    endTime: reservation.endTime,
    guestCount: reservation.guestCount,
    contactPhone: reservation.contactPhone || "",
    specialRequests: reservation.specialRequests || "",
    reservationStatus: reservation.reservationStatus,
    table: reservation.table
      ? {
          id: String(reservation.table._id),
          tableNumber: reservation.table.tableNumber,
          section: reservation.table.section,
          capacity: reservation.table.capacity,
        }
      : null,
  };
}

export default async function CustomerReservationsPage() {
  const [user, settings] = await Promise.all([getSession(), getPublicSettingsSafe()]);

  let bookings = [];
  try {
    await connectDB();
    const reservations = await Reservation.find({ customer: user.id })
      .sort({ reservationDate: -1, startTime: -1 })
      .limit(50)
      .populate("table", "tableNumber capacity section")
      .lean();
    bookings = reservations.map(toBooking);
  } catch (error) {
    console.error("[customer reservations]", error.message);
  }

  const today = todayKey();
  const active = bookings
    .filter(
      (booking) =>
        booking.reservationDate >= today &&
        ["pending", "confirmed"].includes(booking.reservationStatus)
    )
    .sort((a, b) =>
      a.reservationDate === b.reservationDate
        ? a.startTime.localeCompare(b.startTime)
        : a.reservationDate.localeCompare(b.reservationDate)
    );
  const history = bookings.filter((booking) => !active.includes(booking));

  return (
    <div>
      <PageHeader
        eyebrow="Your table"
        title="Reservations"
        description="Modify or cancel an upcoming booking. Changes are checked against live availability before they are saved."
        actions={
          <ButtonLink href="/reservations" size="sm">
            <CalendarCheck className="h-4 w-4" /> Book a table
          </ButtonLink>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader
            title="Upcoming bookings"
            description="Pending bookings are reviewed by the restaurant before they are confirmed."
          />
          {active.length ? (
            <ul className="divide-y divide-charcoal-100">
              {active.map((booking) => (
                <li key={booking.id} className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-lg text-charcoal-900">
                          {formatDateOnly(booking.reservationDate)}
                        </p>
                        <StatusBadge status={booking.reservationStatus} />
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-charcoal-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {formatTime12h(booking.startTime)} – {formatTime12h(booking.endTime)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {booking.guestCount} guest{booking.guestCount === 1 ? "" : "s"}
                        </span>
                        {booking.table ? (
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="h-3.5 w-3.5" />
                            Table {booking.table.tableNumber} · {booking.table.section}
                          </span>
                        ) : null}
                      </p>
                      {booking.specialRequests ? (
                        <p className="mt-2 rounded-lg bg-cream-50 px-3 py-2 text-xs text-charcoal-500">
                          “{booking.specialRequests}”
                        </p>
                      ) : null}
                      <p className="mt-2 text-[11px] uppercase tracking-wider text-charcoal-400">
                        {booking.reservationNumber}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <ModifyReservationDialog
                        reservation={booking}
                        maxAdvanceDays={settings.maxAdvanceDays}
                        maxGuests={settings.maxGuestsPerReservation}
                      />
                      <CancelReservationButton
                        reservationId={booking.id}
                        reference={booking.reservationNumber}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <CardBody>
              <EmptyState
                icon={CalendarCheck}
                title="No upcoming reservations"
                description="Book a table and we will hold it for you. Live availability means you only see genuinely free seats."
                action={<ButtonLink href="/reservations">Reserve a table</ButtonLink>}
              />
            </CardBody>
          )}
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-charcoal-900">Booking policy</h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-charcoal-500">
              <li>Tables are held for {settings.reservationDurationMinutes} minutes.</li>
              <li>Free cancellation up to {settings.cancellationWindowHours} hours ahead.</li>
              <li>Change a booking at least {settings.minAdvanceHours} hours ahead.</li>
              <li>Online bookings cover parties of up to {settings.maxGuestsPerReservation}.</li>
            </ul>
            <a
              href={`tel:${settings.phone}`}
              className="mt-4 block rounded-xl bg-burgundy-50 px-3.5 py-2.5 text-xs font-medium text-burgundy-700 hover:bg-burgundy-100"
            >
              Need something else? Call {settings.phone}
            </a>
          </Card>
        </div>
      </div>

      {history.length ? (
        <Card className="mt-6 overflow-hidden">
          <CardHeader title="Past bookings" description="Your reservation history." />
          <div className="overflow-x-auto">
            <table className="table-base min-w-[620px]">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Guests</th>
                  <th>Table</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {history.map((booking) => (
                  <tr key={booking.id}>
                    <td className="font-medium text-charcoal-800">{booking.reservationNumber}</td>
                    <td>{formatDateOnly(booking.reservationDate)}</td>
                    <td>{formatTime12h(booking.startTime)}</td>
                    <td>{booking.guestCount}</td>
                    <td>{booking.table ? `Table ${booking.table.tableNumber}` : "—"}</td>
                    <td>
                      <StatusBadge status={booking.reservationStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
