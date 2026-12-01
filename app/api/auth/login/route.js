import { connectDB } from "@/lib/mongodb";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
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
import { loginSchema } from "@/lib/validations/auth";
import { publicUser } from "@/lib/serialize";
import { homeForRole } from "@/lib/utils";
import User from "@/models/User";

export const POST = route(async (request) => {
  assertSameOrigin(request);

  const body = await parseJson(request);
  const data = await parseWith(loginSchema, body);

  enforceRateLimit(`login:${getClientIp(request)}:${data.email}`, {
    limit: 8,
    windowMs: 15 * 60 * 1000,
  });

  await connectDB();
  const user = await User.findOne({ email: data.email }).select("+passwordHash");

  if (!user || !(await verifyPassword(data.password, user.passwordHash))) {
    throw new ApiError(401, "Email or password is incorrect.");
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      "This account has been deactivated. Please contact the restaurant."
    );
  }

  user.lastLoginAt = new Date();
  await user.save();

  await setSessionCookie(user);

  return ok({
    user: publicUser(user),
    redirectTo: user.mustChangePassword ? "/account/password" : homeForRole(user.role),
  });
});
