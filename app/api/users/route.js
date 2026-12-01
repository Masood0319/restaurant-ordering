import { connectDB } from "@/lib/mongodb";
import { hashPassword, requireUser } from "@/lib/auth";
import {
  ApiError,
  assertSameOrigin,
  ok,
  parseJson,
  parsePagination,
  parseWith,
  route,
} from "@/lib/api";
import { createUserSchema } from "@/lib/validations/auth";
import { publicUser } from "@/lib/serialize";
import { createNotification } from "@/lib/notify";
import User from "@/models/User";
import Order from "@/models/Order";

export const dynamic = "force-dynamic";

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const GET = route(async (request) => {
  await requireUser(["admin"]);
  const { searchParams } = new URL(request.url);
  const role = searchParams.get("role");
  const q = searchParams.get("q");
  const { page, limit, skip } = parsePagination(searchParams, {
    defaultLimit: 10,
    maxLimit: 50,
  });

  await connectDB();
  const filter = {};
  if (role && ["customer", "staff", "admin"].includes(role)) filter.role = role;
  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ fullName: regex }, { email: regex }, { phone: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  const stats = await Order.aggregate([
    { $match: { customer: { $in: users.map((user) => user._id) }, orderStatus: { $ne: "cancelled" } } },
    {
      $group: {
        _id: "$customer",
        orders: { $sum: 1 },
        spent: { $sum: "$totalAmount" },
      },
    },
  ]);
  const statMap = new Map(stats.map((row) => [String(row._id), row]));

  return ok({
    users: users.map((user) => ({
      ...publicUser(user),
      orderCount: statMap.get(String(user._id))?.orders || 0,
      totalSpent: Math.round((statMap.get(String(user._id))?.spent || 0) * 100) / 100,
    })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
});

export const POST = route(async (request) => {
  assertSameOrigin(request);
  const admin = await requireUser(["admin"]);

  const body = await parseJson(request);
  const data = await parseWith(createUserSchema, body);

  await connectDB();
  const existing = await User.findOne({ email: data.email }).select("_id").lean();
  if (existing) throw new ApiError(409, "An account with that email already exists.");

  const user = await User.create({
    fullName: data.fullName,
    email: data.email,
    phone: data.phone || "",
    role: data.role,
    passwordHash: await hashPassword(data.password),
    mustChangePassword: true,
    isActive: true,
  });

  await createNotification({
    recipient: user._id,
    title: "Your Saffron Table account is ready",
    message: `An account was created for you by ${admin.fullName}. Sign in and choose a new password.`,
    type: "account",
    link: "/account/password",
    email: true,
    emailSubject: "Your Saffron Table staff account",
  });

  return ok({ user: publicUser(user) }, 201);
});
