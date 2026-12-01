import { connectDB } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth";
import { assertSameOrigin, ok, route } from "@/lib/api";
import Notification from "@/models/Notification";

export const dynamic = "force-dynamic";

export const GET = route(async (request) => {
  const user = await requireUser();
  await connectDB();

  const [notifications, unread] = await Promise.all([
    Notification.find({ recipient: user.id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
    Notification.countDocuments({ recipient: user.id, isRead: false }),
  ]);

  return ok({
    notifications: notifications.map((notification) => ({
      id: String(notification._id),
      title: notification.title,
      message: notification.message,
      type: notification.type,
      link: notification.link || "",
      isRead: notification.isRead,
      createdAt: notification.createdAt,
    })),
    unread,
  });
});

export const PATCH = route(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser();
  await connectDB();

  await Notification.updateMany(
    { recipient: user.id, isRead: false },
    { $set: { isRead: true } }
  );

  return ok({ markedAll: true });
});
