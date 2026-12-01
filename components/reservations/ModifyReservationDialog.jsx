"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Field";
import { apiFetch } from "@/lib/client";
import { addDaysToKey, cn, formatTime12h, todayKey } from "@/lib/utils";

export function ModifyReservationDialog({
  reservation,
  maxAdvanceDays = 60,
  maxGuests = 12,
}) {
  const router = useRouter();
  const today = todayKey();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(reservation.reservationDate);
  const [guests, setGuests] = useState(reservation.guestCount);
  const [time, setTime] = useState(reservation.startTime);
  const [tableId, setTableId] = useState(reservation.table?.id || "");
  const [phone, setPhone] = useState(reservation.contactPhone || "");
  const [requests, setRequests] = useState(reservation.specialRequests || "");
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadAvailability = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `/api/reservations/availability?date=${date}&guests=${guests}`,
        { cache: "no-store" }
      );
      const payload = await response.json();
      if (!response.ok || payload.ok === false) {
        throw new Error(payload?.error?.message || "Could not load availability.");
      }
      setAvailability(payload.data);
    } catch (requestError) {
      setError(requestError.message);
      setAvailability(null);
    } finally {
      setLoading(false);
    }
  }, [date, guests]);

  useEffect(() => {
    if (!open) return;
    setTime("");
    setTableId("");
    loadAvailability();
  }, [open, loadAvailability]);

  const tablesAtTime =
    availability && time
      ? availability.tables.filter((table) => table.availableSlots.includes(time))
      : [];

  async function submit() {
    if (!time || !tableId) {
      setError("Choose a new time and table.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await apiFetch(`/api/reservations/${reservation.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          action: "modify",
          reservationDate: date,
          startTime: time,
          guestCount: Number(guests),
          table: tableId,
          contactPhone: phone,
          specialRequests: requests,
        }),
      });
      toast.success("Reservation updated. We will confirm the new details.");
      setOpen(false);
      router.refresh();
    } catch (requestError) {
      setError(requestError.message);
      toast.error(requestError.message);
      if (requestError.status === 409) loadAvailability();
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <CalendarClock className="h-4 w-4" /> Modify
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Change your reservation"
        description={`Reference ${reservation.reservationNumber}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Keep current booking
            </Button>
            <Button onClick={submit} loading={saving} disabled={loading || !time || !tableId}>
              Save changes
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {error ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </p>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Date"
              type="date"
              min={today}
              max={addDaysToKey(today, maxAdvanceDays)}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required
            />
            <div>
              <label className="label" htmlFor="modify-guests">
                Guests
              </label>
              <select
                id="modify-guests"
                className="input"
                value={guests}
                onChange={(event) => setGuests(Number(event.target.value))}
              >
                {Array.from({ length: maxGuests }, (_, index) => index + 1).map((count) => (
                  <option key={count} value={count}>
                    {count} guest{count === 1 ? "" : "s"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="label mb-0">Available times</span>
            {loading ? (
              <p className="mt-2 flex items-center gap-2 text-sm text-charcoal-400">
                <Loader2 className="h-4 w-4 animate-spin" /> Checking the reservation book…
              </p>
            ) : availability?.closed ? (
              <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-800">
                We are closed on that day.
              </p>
            ) : availability?.slotTimes?.length ? (
              <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {availability.slotTimes.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => {
                      setTime(slot);
                      setTableId("");
                    }}
                    className={cn(
                      "rounded-xl border px-2 py-2 text-xs font-medium transition",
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
              <p className="mt-2 text-sm text-charcoal-500">
                No tables are free for this party size on that date.
              </p>
            )}
          </div>

          {time ? (
            <div>
              <span className="label mb-0">Choose a table</span>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {tablesAtTime.map((table) => (
                  <button
                    key={table.id}
                    type="button"
                    onClick={() => setTableId(table.id)}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-left text-sm transition",
                      tableId === table.id
                        ? "border-burgundy-500 bg-burgundy-50/60"
                        : "border-charcoal-200 hover:border-burgundy-200"
                    )}
                  >
                    <span className="font-semibold text-charcoal-900">
                      Table {table.tableNumber}
                    </span>
                    <span className="ml-2 text-xs text-charcoal-400">
                      {table.section} · seats {table.capacity}
                    </span>
                  </button>
                ))}
              </div>
              {!tablesAtTime.length ? (
                <p className="mt-2 text-xs text-charcoal-500">
                  No table is free at that time. Pick another slot.
                </p>
              ) : null}
            </div>
          ) : null}

          <Input
            label="Contact number"
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            required
          />
          <Textarea
            label="Special requests (optional)"
            value={requests}
            onChange={(event) => setRequests(event.target.value)}
            maxLength={500}
          />
        </div>
      </Modal>
    </>
  );
}
