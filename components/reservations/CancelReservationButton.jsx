"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { apiFetch } from "@/lib/client";

export function CancelReservationButton({ reservationId, reference }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function cancel() {
    setLoading(true);
    try {
      await apiFetch(`/api/reservations/${reservationId}`, { method: "DELETE" });
      toast.success(`Reservation ${reference} cancelled.`);
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        Cancel booking
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={cancel}
        loading={loading}
        title="Cancel this reservation?"
        description={`Reservation ${reference} will be released and the table becomes available to other guests. Cancellations inside the policy window may need a call to the restaurant.`}
        confirmLabel="Cancel reservation"
        cancelLabel="Keep booking"
      />
    </>
  );
}
