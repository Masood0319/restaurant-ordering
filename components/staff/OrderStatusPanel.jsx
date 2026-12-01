"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { apiFetch, errorMessage } from "@/lib/client";
import { ORDER_STATUS_LABELS } from "@/lib/utils";

const NEXT_STATUSES = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["out_for_delivery", "completed", "cancelled"],
  out_for_delivery: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

const PRIMARY_LABEL = {
  confirmed: "Confirm order",
  preparing: "Start preparing",
  ready: "Mark ready",
  out_for_delivery: "Send for delivery",
  completed: "Complete order",
  cancelled: "Cancel order",
};

export function OrderStatusPanel({ orderId, orderNumber, status, size = "sm" }) {
  const router = useRouter();
  const [pending, setPending] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);

  const options = NEXT_STATUSES[status] || [];

  async function update(nextStatus, note = "") {
    setPending(nextStatus);
    try {
      await apiFetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        body: JSON.stringify({ orderStatus: nextStatus, note }),
      });
      toast.success(
        `${orderNumber} moved to ${ORDER_STATUS_LABELS[nextStatus].toLowerCase()}.`
      );
      setConfirmCancel(false);
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending("");
    }
  }

  if (!options.length) {
    return <p className="text-xs text-charcoal-400">No further changes available.</p>;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {options
        .filter((option) => option !== "cancelled")
        .map((option) => (
          <Button
            key={option}
            size={size}
            variant={option === "completed" ? "dark" : "primary"}
            loading={pending === option}
            onClick={() => update(option)}
          >
            <Check className="h-3.5 w-3.5" /> {PRIMARY_LABEL[option] || ORDER_STATUS_LABELS[option]}
          </Button>
        ))}
      {options.includes("cancelled") ? (
        <>
          <Button
            size={size}
            variant="outline"
            onClick={() => setConfirmCancel(true)}
            disabled={Boolean(pending)}
          >
            <XCircle className="h-3.5 w-3.5" /> Cancel
          </Button>
          <ConfirmDialog
            open={confirmCancel}
            onClose={() => setConfirmCancel(false)}
            onConfirm={() => update("cancelled", "Cancelled by the restaurant team")}
            loading={pending === "cancelled"}
            title={`Cancel ${orderNumber}?`}
            description="The customer is notified immediately. This cannot be undone."
            confirmLabel="Cancel order"
            cancelLabel="Keep order"
          />
        </>
      ) : null}
    </div>
  );
}
