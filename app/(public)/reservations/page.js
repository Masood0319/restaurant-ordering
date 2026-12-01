import Link from "next/link";
import {
  CalendarCheck,
  CalendarDays,
  Clock,
  Info,
  Lock,
  Phone,
  Users,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { getPublicSettingsSafe } from "@/lib/settings";
import { ReservationWizard } from "@/components/reservations/ReservationWizard";
import { CancelReservationButton } from "@/components/reservations/CancelReservationButton";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ButtonLink } from "@/components/ui/Button";
import { formatDateOnly, formatTime12h, todayKey } from "@/lib/utils";
import Reservation from "@/models/Reservation";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Reserve a table",
  description:
    "Check live table availability at Saffron Table and request a reservation for your party.",
};

export default async function ReservationsPage() {
  const [user, settings] = await Promise.all([getSession(), getPublicSettingsSafe()]);

  let upcoming = [];
  if (user?.role === "customer") {
    try {
      const reservations = await Reservation.find({
        customer: user.id,
        reservationDate: { $gte: new Date(`${todayKey()}T00:00:00.000Z`) },
        reservationStatus: { $in: ["pending", "confirmed"] },
      })
        .sort({ reservationDate: 1, startTime: 1 })
        .limit(5)
        .populate("table", "tableNumber capacity section")
        .lean();

      upcoming = reservations.map((reservation) => ({
        id: String(reservation._id),
        reference: reservation.reservationNumber,
        date: reservation.reservationDate.toISOString().slice(0, 10),
        startTime: reservation.startTime,
        endTime: reservation.endTime,
        guests: reservation.guestCount,
        status: reservation.reservationStatus,
        tableNumber: reservation.table?.tableNumber || null,
        section: reservation.table?.section || "",
      }));
    } catch (error) {
      console.error("[reservations] unable to load bookings:", error.message);
    }
  }

  return (
    <>
      <section className="border-b border-charcoal-100 bg-cream-100/70">
        <div className="container-page py-12 sm:py-16">
          <p className="eyebrow">Reservations</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-5">
            <div>
              <h1 className="font-display text-4xl sm:text-5xl">Reserve your table</h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-charcoal-500">
                Live availability, real tables, and a two-minute booking. Choose a date and party
                size, pick the table you like, and we will confirm it personally.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-4 rounded-2xl border border-charcoal-100 bg-white px-5 py-4 text-center shadow-soft">
              <div>
                <p className="font-display text-xl text-burgundy-700">
                  {settings.reservationDurationMinutes}
                </p>
                <p className="text-[10px] uppercase tracking-wider text-charcoal-400">Min seated</p>
              </div>
              <div>
                <p className="font-display text-xl text-burgundy-700">{settings.maxGuestsPerReservation}</p>
                <p className="text-[10px] uppercase tracking-wider text-charcoal-400">Max online</p>
              </div>
              <div>
                <p className="font-display text-xl text-burgundy-700">{settings.maxAdvanceDays}</p>
                <p className="text-[10px] uppercase tracking-wider text-charcoal-400">Days ahead</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page grid items-start gap-8 py-10 lg:grid-cols-[1.55fr_1fr] lg:py-14">
        <div>
          {user ? (
            user.role === "customer" ? (
              <ReservationWizard settings={settings} user={user} />
            ) : (
              <div className="card p-8">
                <Lock className="h-6 w-6 text-burgundy-600" />
                <h2 className="mt-4 font-display text-2xl">Bookings use a customer account</h2>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-charcoal-500">
                  You are signed in as {user.role}. Reservations are managed by guests; open your
                  workspace to see the live reservation book for today.
                </p>
                <ButtonLink
                  href={user.role === "admin" ? "/admin/reservations" : "/staff/reservations"}
                  className="mt-5"
                >
                  Open reservation book
                </ButtonLink>
              </div>
            )
          ) : (
            <div className="card overflow-hidden">
              <div className="border-b border-charcoal-100 bg-white p-8">
                <CalendarCheck className="h-6 w-6 text-gold-600" />
                <h2 className="mt-4 font-display text-2xl">Sign in to reserve</h2>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-charcoal-500">
                  We hold reservations against a guest account so you can modify, cancel, and see
                  your booking history. Creating an account takes less than a minute.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <ButtonLink href="/login?next=/reservations">Sign in</ButtonLink>
                  <ButtonLink href="/register?next=/reservations" variant="outline">
                    Create an account
                  </ButtonLink>
                </div>
              </div>
              <div className="grid gap-4 bg-cream-50/60 p-8 sm:grid-cols-3">
                {[
                  { icon: CalendarDays, title: "Live availability", text: "Only genuinely free tables." },
                  { icon: Clock, title: "Instant summary", text: "Duration and buffer included." },
                  { icon: Users, title: "Guest details", text: "Requests saved to your booking." },
                ].map((item) => (
                  <div key={item.title}>
                    <item.icon className="h-4 w-4 text-burgundy-600" />
                    <p className="mt-2 text-sm font-semibold text-charcoal-800">{item.title}</p>
                    <p className="mt-0.5 text-xs text-charcoal-400">{item.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-charcoal-900">
              <Info className="h-4 w-4 text-gold-600" /> Good to know
            </h2>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-charcoal-500">
              <li className="flex gap-2">
                <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-gold-500" />
                Tables are held for {settings.reservationDurationMinutes} minutes. If you need longer,
                add a note and we will arrange it.
              </li>
              <li className="flex gap-2">
                <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-gold-500" />
                We allow {settings.reservationBufferMinutes} minutes between bookings to reset the
                table, which is why some slots appear unavailable.
              </li>
              <li className="flex gap-2">
                <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-gold-500" />
                Same-day bookings close {settings.minAdvanceHours} hours before service.
              </li>
              <li className="flex gap-2">
                <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-gold-500" />
                Free cancellation up to {settings.cancellationWindowHours} hours before your booking.
                Inside that window, please call us.
              </li>
              <li className="flex gap-2">
                <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-gold-500" />
                Every reservation is reviewed by our team before it is confirmed.
              </li>
            </ul>
            <a
              href={`tel:${settings.phone}`}
              className="mt-4 flex items-center gap-2 rounded-xl bg-burgundy-50 px-3.5 py-2.5 text-xs font-medium text-burgundy-700 hover:bg-burgundy-100"
            >
              <Phone className="h-3.5 w-3.5" /> Prefer to call? {settings.phone}
            </a>
          </div>

          {upcoming.length ? (
            <div className="card p-5">
              <h2 className="text-sm font-semibold text-charcoal-900">Upcoming bookings</h2>
              <ul className="mt-3 space-y-3">
                {upcoming.map((booking) => (
                  <li key={booking.id} className="rounded-xl border border-charcoal-100 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-charcoal-800">
                        {formatDateOnly(booking.date)}
                      </p>
                      <StatusBadge status={booking.status} />
                    </div>
                    <p className="mt-1 text-xs text-charcoal-500">
                      {formatTime12h(booking.startTime)} – {formatTime12h(booking.endTime)} ·{" "}
                      {booking.guests} guest{booking.guests === 1 ? "" : "s"}
                      {booking.tableNumber ? ` · Table ${booking.tableNumber}` : ""}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-[10px] uppercase tracking-wider text-charcoal-400">
                        {booking.reference}
                      </span>
                      <CancelReservationButton reservationId={booking.id} reference={booking.reference} />
                    </div>
                  </li>
                ))}
              </ul>
              <Link href="/customer/reservations" className="link-quiet mt-4 inline-block text-xs">
                Manage all reservations →
              </Link>
            </div>
          ) : null}
        </aside>
      </section>
    </>
  );
}
