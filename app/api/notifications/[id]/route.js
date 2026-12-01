import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth";
import { ApiError, assertSameOrigin, ok, route } from "@/lib/api";
import Notification from "@/models/Notification";

export const PATCH = route(async (request, context) => {
  assertSameOrigin(request);
  const user = await requireUser();
  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, "Notification not found.");

  await connectDB();
  const notification = await Notification.findOneAndUpdate(
    { _id: id, recipient: user.id },
    { isRead: true },
    { new: true }
  ).lean();

  if (!notification) throw new ApiError(404, "Notification not found.");

  return ok({ id: String(notification._id), isRead: true });
});
