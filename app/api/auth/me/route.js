import { getSession } from "@/lib/auth";
import { ok, route } from "@/lib/api";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const user = await getSession();
  return ok({ user: user || null, authenticated: Boolean(user) });
});
