import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { hashPassword, requireUser } from "@/lib/auth";
import {
  ApiError,
  assertSameOrigin,
  ok,
  parseJson,
  parseWith,
  route,
} from "@/lib/api";
import { updateUserSchema } from "@/lib/validations/auth";
import { publicUser } from "@/lib/serialize";
import { serializeOrder } from "@/lib/orders";
import { serializeReservation } from "@/lib/reservations";
import { createNotification } from "@/lib/notify";
import Order from "@/models/Order";
import Reservation from "@/models/Reservation";
import User from "@/models/User";

export const dynamic = "force-dynamic";

export const GET = route(async (request, context) => {
  await requireUser(["admin"]);
  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, "Customer not found.");

  await connectDB();
  const user = await User.findById(id).lean();
  if (!user) throw new ApiError(404, "Customer not found.");

  const [orders, reservations, orderStats] = await Promise.all([
    Order.find({ customer: id }).sort({ createdAt: -1 }).limit(10).lean(),
    Reservation.find({ customer: id })
      .sort({ reservationDate: -1 })
      .limit(10)
      .populate("table", "tableNumber capacity section")
      .lean(),
    Order.aggregate([
      { $match: { customer: new mongoose.Types.ObjectId(id), orderStatus: { $ne: "cancelled" } } },
      { $group: { _id: null, count: { $sum: 1 }, spent: { $sum: "$totalAmount" } } },
    ]),
  ]);

  return ok({
    user: publicUser(user),
    orders: orders.map(serializeOrder),
    reservations: reservations.map((reservation) => serializeReservation(reservation)),
    stats: {
      orders: orderStats[0]?.count || 0,
      spent: Math.round((orderStats[0]?.spent || 0) * 100) / 100,
    },
  });
});

export const PATCH = route(async (request, context) => {
  assertSameOrigin(request);
  const admin = await requireUser(["admin"]);
  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, "User not found.");

  const body = await parseJson(request);
  const data = await parseWith(updateUserSchema, body);

  await connectDB();
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, "User not found.");

  if (id === admin.id) {
    if (data.isActive === false) {
      throw new ApiError(422, "You cannot deactivate your own account.");
    }
    if (data.role && data.role !== "admin") {
      throw new ApiError(422, "You cannot remove your own administrator role.");
    }
  }

  const losingAdmin =
    user.role === "admin" &&
    ((data.role && data.role !== "admin") || data.isActive === false);

  if (losingAdmin) {
    const adminCount = await User.countDocuments({ role: "admin", isActive: true });
    if (adminCount <= 1) {
      throw new ApiError(422, "At least one active administrator is required.");
    }
  }

  if (data.fullName !== undefined) user.fullName = data.fullName;
  if (data.phone !== undefined) user.phone = data.phone;
  if (data.role !== undefined) user.role = data.role;
  if (data.isActive !== undefined) user.isActive = data.isActive;

  if (data.password) {
    user.passwordHash = await hashPassword(data.password);
    user.mustChangePassword = true;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
  }

  if (data.isActive === false) {
    user.tokenVersion = (user.tokenVersion || 0) + 1;
  }

  await user.save();

  if (data.isActive === false) {
    await createNotification({
      recipient: user._id,
      title: "Account deactivated",
      message: "Your Saffron Table account has been deactivated. Contact the restaurant if this is unexpected.",
      type: "account",
    });
  }

  return ok({ user: publicUser(user) });
});
