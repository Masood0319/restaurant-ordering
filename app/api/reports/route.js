import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { ok, parseWith, route } from "@/lib/api";
import { REPORT_KEYS, REPORT_TYPES, buildReport } from "@/lib/reports";

const querySchema = z.object({
  type: z.enum(REPORT_KEYS).default("revenue"),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const dynamic = "force-dynamic";

export const GET = route(async (request) => {
  await requireUser(["admin"]);
  const { searchParams } = new URL(request.url);
  const params = await parseWith(querySchema, Object.fromEntries(searchParams));

  const report = await buildReport(params);

  return ok({
    type: params.type,
    label: REPORT_TYPES[params.type].label,
    columns: report.columns,
    rows: report.rows,
    from: params.from || null,
    to: params.to || null,
    types: REPORT_KEYS.map((key) => ({ key, label: REPORT_TYPES[key].label })),
  });
});
