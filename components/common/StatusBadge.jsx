import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  RESERVATION_STATUS_LABELS,
  TABLE_STATUS_LABELS,
} from "@/lib/utils";

const STYLES = {
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  confirmed: "border-sky-200 bg-sky-50 text-sky-700",
  preparing: "border-indigo-200 bg-indigo-50 text-indigo-700",
  ready: "border-emerald-200 bg-emerald-50 text-emerald-700",
  out_for_delivery: "border-cyan-200 bg-cyan-50 text-cyan-700",
  completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
  cancelled: "border-red-200 bg-red-50 text-red-700",
  rejected: "border-red-200 bg-red-50 text-red-700",
  "no-show": "border-charcoal-200 bg-charcoal-100 text-charcoal-600",
  available: "border-emerald-200 bg-emerald-50 text-emerald-700",
  reserved: "border-amber-200 bg-amber-50 text-amber-700",
  occupied: "border-burgundy-200 bg-burgundy-50 text-burgundy-700",
  cleaning: "border-sky-200 bg-sky-50 text-sky-700",
  paid: "border-emerald-200 bg-emerald-50 text-emerald-700",
  unpaid: "border-amber-200 bg-amber-50 text-amber-700",
  failed: "border-red-200 bg-red-50 text-red-700",
  refunded: "border-charcoal-200 bg-charcoal-100 text-charcoal-600",
};

const LABELS = {
  ...ORDER_STATUS_LABELS,
  ...RESERVATION_STATUS_LABELS,
  ...PAYMENT_STATUS_LABELS,
  ...TABLE_STATUS_LABELS,
};

export function StatusBadge({ status, label }) {
  if (!status) return null;
  const text = label || LABELS[status] || status.replace(/_/g, " ");
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
        STYLES[status] || STYLES.pending
      }`}
    >
      {text}
    </span>
  );
}
