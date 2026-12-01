import { createHash, randomBytes } from "crypto";
import { connectDB } from "@/lib/mongodb";
import {
  assertSameOrigin,
  getClientIp,
  ok,
  parseJson,
  parseWith,
  route,
} from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { forgotPasswordSchema } from "@/lib/validations/auth";
import { emailTemplate, isEmailConfigured, sendEmail } from "@/lib/mailer";
import { appBaseUrl } from "@/lib/urls";
import User from "@/models/User";

export const POST = route(async (request) => {
  assertSameOrigin(request);
  const body = await parseJson(request);
  const data = await parseWith(forgotPasswordSchema, body);

  enforceRateLimit(`forgot:${getClientIp(request)}`, {
    limit: 4,
    windowMs: 30 * 60 * 1000,
  });

  await connectDB();
  const user = await User.findOne({ email: data.email, isActive: true });

  let emailSent = false;
  if (user) {
    const token = randomBytes(32).toString("hex");
    user.resetTokenHash = createHash("sha256").update(token).digest("hex");
    user.resetTokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    const resetUrl = `${appBaseUrl(request)}/forgot-password?token=${token}`;

    if (isEmailConfigured()) {
      const result = await sendEmail({
        to: user.email,
        subject: "Reset your Saffron Table password",
        html: emailTemplate({
          heading: "Reset your password",
          intro:
            "We received a request to reset the password on your Saffron Table account. This link expires in one hour.",
          ctaLabel: "Choose a new password",
          ctaUrl: resetUrl,
        }),
      });
      emailSent = result.sent;
    } else {
      // Local development aid only — never returned to the client.
      console.info(`[auth] EMAIL not configured. Password reset link: ${resetUrl}`);
    }
  }

  return ok({
    message:
      "If that email is registered, a password reset link is on its way. Check your inbox and spam folder.",
    emailSent,
    emailConfigured: isEmailConfigured(),
  });
});
