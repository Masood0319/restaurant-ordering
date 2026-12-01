"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Users,
  Utensils,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Field";
import { StatusBadge } from "@/components/common/StatusBadge";
import { apiFetch } from "@/lib/client";
import {
  addDaysToKey,
  cn,
  formatDateOnly,
  formatTime12h,
  fromDateKey,
  todayKeyInZone,
  WEEKDAY_NAMES,
} from "@/lib/utils";

const STEPS = [
  { id: 1, label: "Date & time" },
  { id: 2, label: "Choose a table" },
  { id: 3, label: "Confirm" },
];

export function ReservationWizard({ settings, user }) {
  const timeZone = settings.timezone || "America/Los_Angeles";
  const minDate = todayKeyInZone(timeZone);
  const maxDate = addDaysToKey(minDate, Number(settings.maxAdvanceDays) || 60);

  const [step, setStep] = useState(1);
  const [date, setDate] = useState(minDate);
  const [guests, setGuests] = useState(2);
  const [time, setTime] = useState("");
  const [tableId, setTableId] = useState("");
  const [phone, setPhone] = useState(user.phone || "");
  const [requests, setRequests] = useState("");
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  const loadAvailability = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(
          `/api/reservations/availability?date=${date}&guests=${guests}`,
          { signal, cache: "no-store" }
        );
        const payload = await response.json();
        if (!response.ok || payload.ok === false) {
          throw new Error(payload?.error?.message || "Could not load availability.");
        }
        setAvailability(payload.data);
      } catch (requestError) {
        if (requestError.name === "AbortError") return;
        setError(requestError.message);
        setAvailability(null);
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [date, guests]
  );

  useEffect(() => {
    const controller = new AbortController();
    setTime("");
    setTableId("");
    setStep(1);
    loadAvailability(controller.signal);
    return () => controller.abort();
  }, [loadAvailability]);

  const featuredHours = availability?.hours;
  const slotTimes = availability?.slotTimes || [];

  const tablesForTime = useMemo(() => {
    if (!availability || !time) return [];
    return availability.tables.filter((table) => table.availableSlots.includes(time));
  }, [availability, time]);

  const selectedTable = tablesForTime.find((table) => table.id === tableId) || null;

  async function submit() {
    if (!phone.trim()) {
      setError("Add a contact number so the restaurant can reach you.");
      return;
    }
    if (!selectedTable) {
      setError("Choose a table to continue.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const data = await apiFetch("/api/reservations", {
        method: "POST",
        body: JSON.stringify({
          reservationDate: date,
          startTime: time,
          guestCount: Number(guests),
          table: selectedTable.id,
          contactPhone: phone,
          specialRequests: requests,
        }),
      });
      setConfirmation(data.reservation);
      setStep(4);
      toast.success("Reservation requested.");
    } catch (requestError) {
      setError(requestError.message);
      toast.error(requestError.message);
      if (requestError.status === 409) {
        setStep(2);
        loadAvailability();
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmation) {
    return (
      <div className="card overflow-hidden">
        <div className="border-b border-charcoal-100 bg-emerald-50/60 px-6 py-8 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-emerald-600 shadow-sm">
            <CheckCircle2 className="h-7 w-7" />
          </span>
          <h2 className="mt-4 font-display text-2xl">Your table request is in</h2>
          <p className="mt-1 text-sm text-charcoal-500">
            Reference <span className="font-semibold text-charcoal-800">{confirmation.reservationNumber}</span>{" "}
            · <StatusBadge status={confirmation.reservationStatus} />
          </p>
        </div>

        <dl className="grid gap-4 px-6 py-6 sm:grid-cols-2">
          <div>
            <dt className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-charcoal-400">
              <CalendarDays className="h-3.5 w-3.5" /> Date
            </dt>
            <dd className="mt-1 text-sm font-medium text-charcoal-800">
              {formatDateOnly(confirmation.reservationDate)}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-charcoal-400">
              <Clock className="h-3.5 w-3.5" /> Time
            </dt>
            <dd className="mt-1 text-sm font-medium text-charcoal-800">
              {formatTime12h(confirmation.startTime)} – {formatTime12h(confirmation.endTime)}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-charcoal-400">
              <Users className="h-3.5 w-3.5" /> Guests
            </dt>
            <dd className="mt-1 text-sm font-medium text-charcoal-800">
              {confirmation.guestCount} guest{confirmation.guestCount === 1 ? "" : "s"}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-charcoal-400">
              <Utensils className="h-3.5 w-3.5" /> Table
            </dt>
            <dd className="mt-1 text-sm font-medium text-charcoal-800">
              {confirmation.table
                ? `Table ${confirmation.table.tableNumber} · ${confirmation.table.section}`
                : "Assigned by the restaurant"}
            </dd>
          </div>
        </dl>

        <div className="border-t border-charcoal-100 bg-cream-50/60 px-6 py-5">
          <p className="text-sm leading-relaxed text-charcoal-600">
            The restaurant will confirm your booking shortly. You will receive an in-app notification
            and, when email is configured, an email confirmation.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button onClick={() => { setConfirmation(null); setStep(1); setTime(""); setTableId(""); }}>
              Book another table
            </Button>
            <Link
              href="/customer/reservations"
              className="inline-flex h-11 items-center rounded-xl border border-charcoal-200 bg-white px-5 text-sm font-semibold text-charcoal-700 hover:bg-charcoal-50"
            >
              View my reservations
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="border-b border-charcoal-100 bg-white px-5 py-4">
        <ol className="flex items-center gap-2">
          {STEPS.map((entry, index) => (
            <li key={entry.id} className="flex flex-1 items-center gap-2">
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                  step === entry.id
                    ? "border-burgundy-600 bg-burgundy-600 text-cream-100"
                    : step > entry.id
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-charcoal-200 bg-white text-charcoal-400"
                )}
              >
                {step > entry.id ? "✓" : entry.id}
              </span>
              <span
                className={cn(
                  "hidden text-xs font-medium sm:block",
                  step === entry.id ? "text-charcoal-900" : "text-charcoal-400"
                )}
              >
                {entry.label}
              </span>
              {index < STEPS.length - 1 ? (
                <span className="h-px flex-1 bg-charcoal-100" aria-hidden="true" />
              ) : null}
            </li>
          ))}
        </ol>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        {error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        {step === 1 ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="reservation-date">
                  Date
                </label>
                <input
                  id="reservation-date"
                  type="date"
                  min={minDate}
                  max={maxDate}
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  className="input"
                />
                <p className="hint">
                  {date ? WEEKDAY_NAMES[fromDateKey(date)?.getUTCDay() ?? 0] : ""} · booking up to{" "}
                  {settings.maxAdvanceDays} days ahead
                </p>
              </div>

              <div>
                <label className="label" htmlFor="reservation-guests">
                  Guests
                </label>
                <select
                  id="reservation-guests"
                  className="input"
                  value={guests}
                  onChange={(event) => setGuests(Number(event.target.value))}
                >
                  {Array.from({ length: settings.maxGuestsPerReservation }, (_, index) => index + 1).map(
                    (count) => (
                      <option key={count} value={count}>
                        {count} guest{count === 1 ? "" : "s"}
                      </option>
                    )
                  )}
                </select>
                <p className="hint">Larger parties: call {settings.phone}</p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="label mb-0">Available times</span>
                {featuredHours && !featuredHours.closed ? (
                  <span className="text-[11px] text-charcoal-400">
                    {formatTime12h(featuredHours.open)} – {formatTime12h(featuredHours.close)}
                  </span>
                ) : null}
              </div>

              {loading ? (
                <div className="mt-2 flex items-center gap-2 rounded-xl border border-charcoal-100 bg-cream-50/60 px-4 py-6 text-sm text-charcoal-400">
                  <Loader2 className="h-4 w-4 animate-spin" /> Checking the reservation book…
                </div>
              ) : availability?.closed ? (
                <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-800">
                  We are closed on this day. Please choose another date.
                </p>
              ) : slotTimes.length ? (
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {slotTimes.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTime(slot)}
                      className={cn(
                        "rounded-xl border px-2 py-2.5 text-sm font-medium transition",
                        time === slot
                          ? "border-burgundy-600 bg-burgundy-600 text-cream-100"
                          : "border-charcoal-200 bg-white text-charcoal-600 hover:border-burgundy-300"
                      )}
                    >
                      {formatTime12h(slot)}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="mt-2 rounded-xl border border-charcoal-200 bg-cream-50/60 px-4 py-4 text-sm text-charcoal-500">
                  No tables are available for {guests} guests on this date. Try another day, or call
                  us and we will find a solution.
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-charcoal-100 pt-4">
              <p className="text-[11px] leading-relaxed text-charcoal-400">
                Tables are held for {settings.reservationDurationMinutes} minutes, with a{" "}
                {settings.reservationBufferMinutes}-minute reset between bookings.
              </p>
              <Button onClick={() => setStep(2)} disabled={!time || loading}>
                See tables <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-charcoal-900">
                  {formatDateOnly(date)} · {formatTime12h(time)} · {guests} guests
                </p>
                <p className="text-xs text-charcoal-400">
                  {tablesForTime.length} table{tablesForTime.length === 1 ? "" : "s"} available at
                  this time
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1 text-xs font-medium text-burgundy-700 hover:underline"
              >
                <ArrowLeft className="h-3 w-3" /> Change time
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {tablesForTime.map((table) => (
                <button
                  key={table.id}
                  type="button"
                  onClick={() => setTableId(table.id)}
                  className={cn(
                    "rounded-2xl border p-4 text-left transition",
                    tableId === table.id
                      ? "border-burgundy-500 bg-burgundy-50/60 ring-1 ring-burgundy-500/20"
                      : "border-charcoal-200 bg-white hover:border-burgundy-200"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-lg text-charcoal-900">
                      Table {table.tableNumber}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                      Available
                    </span>
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-charcoal-500">
                    <MapPin className="h-3 w-3" /> {table.section}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-charcoal-500">
                    <Users className="h-3 w-3" /> Seats up to {table.capacity}
                  </p>
                  {table.description ? (
                    <p className="mt-2 line-clamp-2 text-[11px] text-charcoal-400">
                      {table.description}
                    </p>
                  ) : null}
                </button>
              ))}
            </div>

            {!tablesForTime.length ? (
              <p className="rounded-xl border border-charcoal-200 bg-cream-50/60 px-4 py-4 text-sm text-charcoal-500">
                All suitable tables were just taken for this time. Go back and pick another slot.
              </p>
            ) : null}

            <div className="flex items-center justify-between gap-3 border-t border-charcoal-100 pt-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1 text-sm font-medium text-charcoal-500 hover:text-charcoal-800"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
              <Button onClick={() => setStep(3)} disabled={!selectedTable}>
                Continue <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <div className="rounded-2xl border border-charcoal-100 bg-cream-50/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-400">
                Your booking
              </p>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <div className="flex justify-between gap-3 sm:block">
                  <dt className="text-charcoal-400">Date</dt>
                  <dd className="font-medium text-charcoal-800">{formatDateOnly(date)}</dd>
                </div>
                <div className="flex justify-between gap-3 sm:block">
                  <dt className="text-charcoal-400">Time</dt>
                  <dd className="font-medium text-charcoal-800">{formatTime12h(time)}</dd>
                </div>
                <div className="flex justify-between gap-3 sm:block">
                  <dt className="text-charcoal-400">Party</dt>
                  <dd className="font-medium text-charcoal-800">{guests} guests</dd>
                </div>
                <div className="flex justify-between gap-3 sm:block">
                  <dt className="text-charcoal-400">Table</dt>
                  <dd className="font-medium text-charcoal-800">
                    {selectedTable ? `Table ${selectedTable.tableNumber} · ${selectedTable.section}` : "—"}
                  </dd>
                </div>
              </dl>
            </div>

            <Input
              label="Contact number"
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+1 (415) 555-0134"
              required
            />

            <Textarea
              label="Special requests (optional)"
              placeholder="Anniversary, high chair, allergies, quiet corner…"
              value={requests}
              onChange={(event) => setRequests(event.target.value)}
              maxLength={500}
            />

            <div className="rounded-xl bg-cream-50 px-4 py-3 text-[11px] leading-relaxed text-charcoal-500">
              Your table is requested, not yet confirmed. The restaurant reviews every booking and
              will confirm or suggest an alternative. Free cancellation up to{" "}
              {settings.cancellationWindowHours} hours before your reservation.
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-charcoal-100 pt-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1 text-sm font-medium text-charcoal-500 hover:text-charcoal-800"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
              <Button onClick={submit} loading={submitting}>
                Request reservation
              </Button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
