import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { broadcast } from "./realtime.js";
import { emailTemplate, sendEmail } from "./mailer.js";

function shouldEmail(user, type) {
  if (!user?.preferences) return true;
  if (type === "order") return user.preferences.orderUpdates !== false;
  if (type === "reservation") return user.preferences.reservationUpdates !== false;
  return true;
}

export async function createNotification({
  recipient,
  title,
  message,
  type = "system",
  link = "",
  email = false,
  emailSubject,
  emailRows = [],
}) {
  const notification = await Notification.create({
    recipient,
    title,
    message,
    type,
    link,
  });

  broadcast(`user:${recipient}`, "notification", {
    id: String(notification._id),
    title,
    message,
    type,
    link,
    isRead: false,
    createdAt: notification.createdAt,
  });

  if (email) {
    try {
      const user = await User.findById(recipient)
        .select("email fullName preferences")
        .lean();
      if (user?.email && shouldEmail(user, type)) {
        await sendEmail({
          to: user.email,
          subject: emailSubject || title,
          html: emailTemplate({
            heading: title,
            intro: message,
            rows: emailRows,
            ctaLabel: link ? "View details" : undefined,
            ctaUrl: link
              ? `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}${link}`
              : undefined,
          }),
        });
      }
    } catch (error) {
      console.error("[notify] email step failed:", error.message);
    }
  }

  return notification;
}

/** In-app alert for the operations team (no email fan-out). */
export async function notifyOperations({ title, message, link = "", excludeUserId }) {
  const team = await User.find({ role: { $in: ["admin", "staff"] }, isActive: true })
    .select("_id")
    .lean();

  const recipients = team.filter((member) => String(member._id) !== String(excludeUserId));
  if (!recipients.length) return;

  await Notification.insertMany(
    recipients.map((member) => ({
      recipient: member._id,
      title,
      message,
      type: link.includes("reservation") ? "reservation" : "order",
      link,
    }))
  );

  broadcast("ops", "notification", { title, message, link });
}
