import { requireUser } from "@/lib/auth";
import { ok, route } from "@/lib/api";
import { getStaffDashboard } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  await requireUser(["staff", "admin"]);
  const data = await getStaffDashboard();
  return ok(data);
});
