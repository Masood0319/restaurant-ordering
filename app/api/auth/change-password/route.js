import { connectDB } from "@/lib/mongodb";
import { hashPassword, requireUser, setSessionCookie, verifyPassword } from "@/lib/auth";
import {
  ApiError,
  assertSameOrigin,
  ok,
  parseJson,
  parseWith,
  route,
} from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { changePasswordSchema } from "@/lib/validations/auth";
import User from "@/models/User";

export const POST = route(async (request) => {
  assertSameOrigin(request);
  const session = await requireUser();

  enforceRateLimit(`change-password:${session.id}`, {
    limit: 6,
    windowMs: 15 * 60 * 1000,
  });

  const body = await parseJson(request);
  const data = await parseWith(changePasswordSchema, body);

  await connectDB();
  const user = await User.findById(session.id).select("+passwordHash");
  if (!user) throw new ApiError(404, "Account not found.");

  const valid = await verifyPassword(data.currentPassword, user.passwordHash);
  if (!valid) throw new ApiError(401, "Your current password is incorrect.");

  user.passwordHash = await hashPassword(data.newPassword);
  user.mustChangePassword = false;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  // Issue a fresh token so this session stays valid after the version bump.
  await setSessionCookie(user);

  return ok({ changed: true });
});
