import { Check, Circle, XCircle } from "lucide-react";
import { cn, formatDateTime, ORDER_STATUS_LABELS } from "@/lib/utils";

export function OrderTimeline({ order }) {
  const isDelivery = order.orderType === "delivery";
  const steps = [
    { key: "pending", label: "Placed" },
    { key: "confirmed", label: "Confirmed" },
    { key: "preparing", label: "Preparing" },
    { key: "ready", label: isDelivery ? "Packed" : "Ready" },
    ...(isDelivery ? [{ key: "out_for_delivery", label: "On the way" }] : []),
    { key: "completed", label: "Completed" },
  ];

  if (order.orderStatus === "cancelled") {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50/70 p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-red-700">
          <XCircle className="h-4 w-4" /> Order cancelled
        </div>
        <p className="mt-1.5 text-sm text-red-700/80">
          {order.cancelledReason || "This order was cancelled."}
        </p>
        <p className="mt-2 text-xs text-red-700/60">Placed {formatDateTime(order.createdAt)}</p>
      </div>
    );
  }

  const currentIndex = steps.findIndex((step) => step.key === order.orderStatus);
  const historyByStatus = new Map((order.statusHistory || []).map((entry) => [entry.status, entry]));

  return (
    <div className="rounded-2xl border border-charcoal-100 bg-white p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-charcoal-900">Order progress</h3>
        <span className="text-xs text-charcoal-400">
          Currently {ORDER_STATUS_LABELS[order.orderStatus]?.toLowerCase() || order.orderStatus}
        </span>
      </div>

      <ol className="mt-5 grid gap-4 sm:flex sm:items-start sm:justify-between sm:gap-1">
        {steps.map((step, index) => {
          const done = index < currentIndex || order.orderStatus === "completed";
          const active = index === currentIndex;
          const entry = historyByStatus.get(step.key);
          return (
            <li key={step.key} className="flex flex-1 gap-3 sm:flex-col sm:items-center sm:text-center">
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                  done
                    ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                    : active
                      ? "border-burgundy-600 bg-burgundy-600 text-cream-100"
                      : "border-charcoal-200 bg-white text-charcoal-300"
                )}
              >
                {done ? <Check className="h-4 w-4" /> : active ? <Circle className="h-3 w-3 fill-current" /> : index + 1}
              </span>
              <span>
                <span
                  className={cn(
                    "block text-xs font-medium",
                    done || active ? "text-charcoal-800" : "text-charcoal-400"
                  )}
                >
                  {step.label}
                </span>
                {entry?.at ? (
                  <span className="mt-0.5 block text-[10px] text-charcoal-400">
                    {formatDateTime(entry.at)}
                  </span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
