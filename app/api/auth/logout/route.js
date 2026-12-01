import { clearSessionCookie } from "@/lib/auth";
import { assertSameOrigin, ok, route } from "@/lib/api";

export const POST = route(async (request) => {
  assertSameOrigin(request);
  await clearSessionCookie();
  return ok({ signedOut: true });
});
