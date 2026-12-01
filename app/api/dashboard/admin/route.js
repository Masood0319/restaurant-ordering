import { requireUser } from "@/lib/auth";
import { ok, route } from "@/lib/api";
import { getAdminDashboard } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

export const GET = route(async (request) => {
  await requireUser(["admin"]);
  const { searchParams } = new URL(request.url);
  const days = Number(searchParams.get("days")) || 30;
  const data = await getAdminDashboard({ days });
  return ok(data);
});
