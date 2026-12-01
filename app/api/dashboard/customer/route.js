import { requireUser } from "@/lib/auth";
import { ok, route } from "@/lib/api";
import { getCustomerDashboard } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const user = await requireUser(["customer"]);
  const data = await getCustomerDashboard(user.id);
  return ok(data);
});
