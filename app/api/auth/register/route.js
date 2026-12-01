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
import { registerSchema } from "@/lib/validations/auth";
import { publicUser } from "@/lib/serialize";
import { createNotification } from "@/lib/notify";
import User from "@/models/User";

export const POST = route(async (request) => {
  assertSameOrigin(request);
  enforceRateLimit(`register:${getClientIp(request)}`, {
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });

  const body = await parseJson(request);
  const data = await parseWith(registerSchema, body);

  await connectDB();

  const existing = await User.findOne({ email: data.email }).select("_id").lean();
  if (existing) {
    throw new ApiError(409, "An account with that email already exists.");
  }

  const user = await User.create({
    fullName: data.fullName,
    email: data.email,
    phone: data.phone,
    passwordHash: await hashPassword(data.password),
    role: "customer",
  });

  await setSessionCookie(user);

  await createNotification({
    recipient: user._id,
    title: "Welcome to Saffron Table",
    message:
      "Your account is ready. Explore the menu, book a table, and track every order from your dashboard.",
    type: "account",
    link: "/customer/dashboard",
    email: true,
    emailSubject: "Welcome to Saffron Table",
  });

  return ok({ user: publicUser(user) }, 201);
});
