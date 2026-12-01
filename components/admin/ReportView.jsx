"use client";

import { useCallback, useEffect, useState } from "react";
import { BarChart3, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { formatCurrency } from "@/lib/utils";
import { apiFetch, errorMessage } from "@/lib/client";

function isMoneyColumn(header) {
  return /revenue|amount|total|spent|average/i.test(header);
}

export function ReportView({ types, currency }) {
  const [type, setType] = useState(types[0]?.key || "revenue");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const search = new URLSearchParams({ type });
      if (from) search.set("from", from);
      if (to) search.set("to", to);
      const data = await apiFetch(`/api/reports?${search.toString()}`);
      setReport(data);
    } catch (error) {
      toast.error(errorMessage(error));
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [type, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const exportHref = `/api/reports/export?${new URLSearchParams({
    type,
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  }).toString()}`;

  const moneyIndexes = (report?.columns || [])
    .map((column, index) => (isMoneyColumn(column) ? index : -1))
    .filter((index) => index >= 0);

  const totals = new Map();
  moneyIndexes.forEach((index) => {
    totals.set(
      index,
      (report?.rows || []).reduce((sum, row) => sum + (Number(row[index]) || 0), 0)
    );
  });

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="label" htmlFor="report-type">
              Report
            </label>
            <select
              id="report-type"
              className="input h-10 w-52"
              value={type}
              onChange={(event) => setType(event.target.value)}
            >
              {types.map((entry) => (
                <option key={entry.key} value={entry.key}>
                  {entry.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="report-from">
              From
            </label>
            <input
              id="report-from"
              type="date"
              className="input h-10"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="report-to">
              To
            </label>
            <input
              id="report-to"
              type="date"
              className="input h-10"
              value={to}
              onChange={(event) => setTo(event.target.value)}
            />
          </div>
          <Button size="sm" onClick={load} loading={loading}>
            Apply
          </Button>
          <div className="ml-auto flex gap-2">
            {(from || to) && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setFrom("");
                  setTo("");
                }}
              >
                Clear dates
              </Button>
            )}
            <a
              href={exportHref}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-charcoal-200 bg-white px-3.5 text-xs font-semibold text-charcoal-700 hover:bg-charcoal-50"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </a>
          </div>
        </div>
        <p className="mt-2 text-[11px] text-charcoal-400">
          Dates are inclusive and evaluated in the restaurant timezone date. Leave both blank for all
          time.
        </p>
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal-100 px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-charcoal-900">
              <BarChart3 className="h-4 w-4 text-gold-600" /> {report?.label || "Report"}
            </h2>
            <p className="text-xs text-charcoal-400">
              {loading ? "Loading…" : `${report?.rows?.length || 0} rows`}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 px-5 py-12 text-sm text-charcoal-400">
            <Loader2 className="h-4 w-4 animate-spin" /> Building the report…
          </div>
        ) : report?.rows?.length ? (
          <div className="max-h-[640px] overflow-auto">
            <table className="table-base min-w-[680px]">
              <thead className="sticky top-0">
                <tr>
                  {report.columns.map((column) => (
                    <th key={column}>{column}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.rows.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    {row.map((cell, cellIndex) => (
                      <td
                        key={cellIndex}
                        className={cellIndex === 0 ? "font-medium text-charcoal-800" : undefined}
                      >
                        {moneyIndexes.includes(cellIndex)
                          ? formatCurrency(cell, currency)
                          : String(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              {totals.size ? (
                <tfoot>
                  <tr className="bg-cream-50 font-semibold">
                    {report.columns.map((column, index) => (
                      <td key={column} className="border-t border-charcoal-200 px-4 py-3">
                        {index === 0
                          ? "Total"
                          : totals.has(index)
                            ? formatCurrency(totals.get(index), currency)
                            : ""}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
        ) : (
          <p className="px-5 py-12 text-center text-sm text-charcoal-500">
            No data for this report and date range.
          </p>
        )}
      </div>
    </div>
  );
}
