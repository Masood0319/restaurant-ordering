import { createHash } from "crypto";
import { connectDB } from "@/lib/mongodb";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import {
  ApiError,
  assertSameOrigin,
  getClientIp,
  ok,
  parseJson,
  parseWith,
  route,
} from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { resetPasswordSchema } from "@/lib/validations/auth";
import User from "@/models/User";

export const POST = route(async (request) => {
  assertSameOrigin(request);
  enforceRateLimit(`reset:${getClientIp(request)}`, {
    limit: 10,
    windowMs: 30 * 60 * 1000,
  });

  const body = await parseJson(request);
  const data = await parseWith(resetPasswordSchema, body);

  await connectDB();
  const tokenHash = createHash("sha256").update(data.token).digest("hex");

  const user = await User.findOne({
    resetTokenHash: tokenHash,
    resetTokenExpiresAt: { $gt: new Date() },
  }).select("+resetTokenHash +resetTokenExpiresAt +passwordHash");

  if (!user) {
    throw new ApiError(400, "This reset link is invalid or has expired. Request a new one.");
  }

  user.passwordHash = await hashPassword(data.password);
  user.resetTokenHash = undefined;
  user.resetTokenExpiresAt = undefined;
  user.mustChangePassword = false;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  await setSessionCookie(user);

  return ok({ reset: true });
});
