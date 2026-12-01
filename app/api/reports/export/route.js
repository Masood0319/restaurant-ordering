import { requireUser } from "@/lib/auth";
import { route } from "@/lib/api";
import { REPORT_KEYS, buildReport, toCsv } from "@/lib/reports";

export const dynamic = "force-dynamic";

export const GET = route(async (request) => {
  await requireUser(["admin"]);
  const { searchParams } = new URL(request.url);

  const type = searchParams.get("type") || "revenue";
  if (!REPORT_KEYS.includes(type)) {
    return Response.json({ ok: false, error: { message: "Unknown report type." } }, { status: 422 });
  }

  const from = searchParams.get("from") || undefined;
  const to = searchParams.get("to") || undefined;

  const report = await buildReport({ type, from, to });
  const csv = toCsv(report.columns, report.rows);

  return new Response(`\uFEFF${csv}`, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="saffron-table-${type}-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
