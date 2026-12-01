"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";
import { toast } from "sonner";
import { apiFetch, errorMessage } from "@/lib/client";
import { cn, TABLE_STATUS_LABELS } from "@/lib/utils";

const STATUSES = ["available", "occupied", "reserved", "cleaning"];

const TONES = {
  available: "border-emerald-200 bg-emerald-50/70",
  occupied: "border-burgundy-300 bg-burgundy-50",
  reserved: "border-amber-200 bg-amber-50",
  cleaning: "border-sky-200 bg-sky-50",
};

export function TableStatusBoard({ tables }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [local, setLocal] = useState(
    Object.fromEntries(tables.map((table) => [table.id, table.status]))
  );

  async function update(table, status) {
    setBusy(table.id);
    const previous = local[table.id];
    setLocal((current) => ({ ...current, [table.id]: status }));
    try {
      await apiFetch(`/api/tables/${table.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      toast.success(`Table ${table.tableNumber} is now ${TABLE_STATUS_LABELS[status].toLowerCase()}.`);
      router.refresh();
    } catch (error) {
      setLocal((current) => ({ ...current, [table.id]: previous }));
      toast.error(errorMessage(error));
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {tables.map((table) => {
        const status = local[table.id] || table.status;
        return (
          <article
            key={table.id}
            className={cn("rounded-2xl border p-4 transition", TONES[status] || TONES.available)}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-display text-xl text-charcoal-900">Table {table.tableNumber}</p>
                <p className="text-xs text-charcoal-500">{table.section}</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-charcoal-600">
                <Users className="h-3 w-3" /> {table.capacity}
              </span>
            </div>
            <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-charcoal-500">
              {TABLE_STATUS_LABELS[status]}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              {STATUSES.map((option) => (
                <button
                  key={option}
                  type="button"
                  disabled={busy === table.id || option === status}
                  onClick={() => update(table, option)}
                  className={cn(
                    "rounded-lg border px-2 py-1.5 text-[11px] font-medium transition",
                    option === status
                      ? "border-charcoal-300 bg-white text-charcoal-900"
                      : "border-white/70 bg-white/60 text-charcoal-600 hover:bg-white"
                  )}
                >
                  {TABLE_STATUS_LABELS[option]}
                </button>
              ))}
            </div>
          </article>
        );
      })}
    </div>
  );
}
