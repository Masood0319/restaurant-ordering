import {
  assertSameOrigin,
  getClientIp,
  ok,
  parseJson,
  parseWith,
  route,
} from "@/lib/api";
import { contactSchema } from "@/lib/validations/tables";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getSettings } from "@/lib/settings";
import { emailTemplate, isEmailConfigured, sendEmail } from "@/lib/mailer";
import { notifyOperations } from "@/lib/notify";

export const POST = route(async (request) => {
  assertSameOrigin(request);
  enforceRateLimit(`contact:${getClientIp(request)}`, {
    limit: 3,
    windowMs: 60 * 60 * 1000,
  });

  const body = await parseJson(request);
  const data = await parseWith(contactSchema, body);

  const settings = await getSettings();
  const recipient = process.env.RESTAURANT_EMAIL || settings.email;
  let delivered = false;

  if (isEmailConfigured()) {
    const result = await sendEmail({
      to: recipient,
      replyTo: data.email,
      subject: `Website enquiry: ${data.subject}`,
      html: emailTemplate({
        heading: data.subject,
        intro: data.message,
        rows: [
          { label: "From", value: data.name },
          { label: "Email", value: data.email },
          { label: "Phone", value: data.phone || "—" },
        ],
        footer: "Sent from the Saffron Table contact form.",
      }),
    });
    delivered = result.sent;
  }

  await notifyOperations({
    title: "New website enquiry",
    message: `${data.name} · ${data.subject} · ${data.email}`,
    link: "/admin/dashboard",
  });

  return ok({
    delivered,
    message: delivered
      ? "Thank you — your message is on its way. We reply within one business day."
      : "Thank you — your message has been passed to the restaurant team. Email delivery is not configured on this deployment, so our team will follow up from the dashboard.",
  });
});
