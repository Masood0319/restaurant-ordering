"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useCart } from "@/context/CartProvider";
import { apiFetch } from "@/lib/client";

export function CancelOrderButton({ orderId, orderNumber }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function cancel() {
    setLoading(true);
    try {
      await apiFetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        body: JSON.stringify({
          orderStatus: "cancelled",
          cancelledReason: "Cancelled by the customer",
        }),
      });
      toast.success(`Order ${orderNumber} cancelled.`);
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
        <XCircle className="h-4 w-4" /> Cancel order
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={cancel}
        loading={loading}
        title="Cancel this order?"
        description={`Order ${orderNumber} will be cancelled and the kitchen notified. Orders can only be cancelled before preparation starts.`}
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
      />
    </>
  );
}

export function ReorderButton({ items }) {
  const router = useRouter();
  const { add } = useCart();

  function reorder() {
    if (!items.length) {
      toast.error("This order has no items to repeat.");
      return;
    }
    items.forEach((item) => add(item, item.quantity));
    toast.success("Items added to your cart.");
    router.push("/cart");
  }

  return (
    <Button variant="subtle" size="sm" onClick={reorder}>
      <RotateCcw className="h-4 w-4" /> Order again
    </Button>
  );
}
