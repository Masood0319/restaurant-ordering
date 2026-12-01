"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, LayoutGrid, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { apiFetch, errorMessage } from "@/lib/client";
import { cn, formatTime12h } from "@/lib/utils";

const STATUS_ACTIONS = {
  pending: [
    { action: "approve", label: "Approve", tone: "primary" },
    { action: "reject", label: "Reject", tone: "outline" },
    { action: "cancel", label: "Cancel", tone: "ghost" },
  ],
  confirmed: [
    { action: "complete", label: "Mark seated & done", tone: "primary" },
    { action: "no-show", label: "No-show", tone: "outline" },
    { action: "cancel", label: "Cancel", tone: "ghost" },
  ],
};

export function ReservationAdminActions({ reservation }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [tableOpen, setTableOpen] = useState(false);
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(false);
  const [tableId, setTableId] = useState(reservation.table?.id || "");

  const actions = STATUS_ACTIONS[reservation.reservationStatus] || [];

  async function act(action) {
    setBusy(action);
    try {
      await apiFetch(`/api/reservations/${reservation.id}`, {
        method: "PATCH",
        body: JSON.stringify({ action }),
      });
      toast.success(`Reservation ${reservation.reservationNumber} updated.`);
      setConfirm(null);
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy("");
    }
  }

  async function openTablePicker() {
    setTableOpen(true);
    setLoading(true);
    try {
      const response = await fetch(
        `/api/reservations/availability?date=${reservation.reservationDate}&guests=${reservation.guestCount}`,
        { cache: "no-store" }
      );
      const payload = await response.json();
      if (!response.ok || payload.ok === false) {
        throw new Error(payload?.error?.message || "Could not load tables.");
      }
      setAvailability(payload.data);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  async function saveTable() {
    if (!tableId) return;
    setBusy("table");
    try {
      await apiFetch(`/api/reservations/${reservation.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          action: "modify",
          reservationDate: reservation.reservationDate,
          startTime: reservation.startTime,
          guestCount: reservation.guestCount,
          table: tableId,
        }),
      });
      toast.success("Table reassigned.");
      setTableOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy("");
    }
  }

  const candidates = (availability?.tables || []).filter((table) =>
    table.availableSlots?.includes(reservation.startTime)
  );

  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {actions.map((entry) => {
        const needsConfirm = ["reject", "cancel", "no-show"].includes(entry.action);
        return (
          <Button
            key={entry.action}
            size="sm"
            variant={entry.tone}
            loading={busy === entry.action}
            disabled={Boolean(busy)}
            onClick={() => (needsConfirm ? setConfirm(entry) : act(entry.action))}
          >
            {entry.action === "approve" ? <Check className="h-3.5 w-3.5" /> : null}
            {entry.action === "reject" || entry.action === "cancel" ? (
              <X className="h-3.5 w-3.5" />
            ) : null}
            {entry.label}
          </Button>
        );
      })}

      {["pending", "confirmed"].includes(reservation.reservationStatus) ? (
        <Button size="sm" variant="subtle" onClick={openTablePicker} disabled={Boolean(busy)}>
          <LayoutGrid className="h-3.5 w-3.5" /> Table
        </Button>
      ) : null}

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={() => act(confirm.action)}
        loading={busy === confirm?.action}
        title={`${confirm?.label || "Update"} this reservation?`}
        description={`${reservation.reservationNumber} · ${reservation.guestCount} guests at ${formatTime12h(
          reservation.startTime
        )}. The guest is notified immediately.`}
        confirmLabel={confirm?.label || "Confirm"}
        cancelLabel="Keep booking"
      />

      <Modal
        open={tableOpen}
        onClose={() => setTableOpen(false)}
        title="Reassign table"
        description={`${reservation.reservationNumber} · ${reservation.guestCount} guests at ${formatTime12h(
          reservation.startTime
        )}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setTableOpen(false)} disabled={busy === "table"}>
              Close
            </Button>
            <Button onClick={saveTable} loading={busy === "table"} disabled={!tableId || loading}>
              Save table
            </Button>
          </>
        }
      >
        {loading ? (
          <p className="text-sm text-charcoal-400">Checking the reservation book…</p>
        ) : candidates.length ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {candidates.map((table) => (
              <button
                key={table.id}
                type="button"
                onClick={() => setTableId(table.id)}
                className={cn(
                  "rounded-xl border p-3 text-left transition",
                  tableId === table.id
                    ? "border-burgundy-500 bg-burgundy-50/60"
                    : "border-charcoal-200 hover:border-burgundy-200"
                )}
              >
                <p className="text-sm font-semibold text-charcoal-900">
                  Table {table.tableNumber}
                </p>
                <p className="text-xs text-charcoal-500">
                  {table.section} · seats {table.capacity}
                </p>
              </button>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-800">
            No other table is free for this exact window. Change the time with the guest first, or
            release another booking.
          </p>
        )}
      </Modal>
    </div>
  );
}
