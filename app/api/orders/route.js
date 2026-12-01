import { connectDB } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth";
import {
  assertSameOrigin,
  ok,
  parseJson,
  parsePagination,
  parseWith,
  route,
} from "@/lib/api";
import { orderCreateSchema, orderQuerySchema } from "@/lib/validations/orders";
import { createOrder, orderDateFilter, serializeOrder } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { createNotification, notifyOperations } from "@/lib/notify";
import { broadcast } from "@/lib/realtime";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { enforceRateLimit } from "@/lib/rate-limit";
import Order from "@/models/Order";
import User from "@/models/User";

export const dynamic = "force-dynamic";

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const GET = route(async (request) => {
  const user = await requireUser();
  const { searchParams } = new URL(request.url);
  const params = await parseWith(orderQuerySchema, Object.fromEntries(searchParams));
  const { page, limit, skip } = parsePagination(searchParams, {
    defaultLimit: 10,
    maxLimit: 50,
  });

  await connectDB();
  const filter = {};
  if (user.role === "customer") filter.customer = user.id;
  if (params.status) filter.orderStatus = params.status;

  const dateFilter = orderDateFilter(params);
  if (dateFilter) filter.createdAt = dateFilter;

  if (params.q) {
    const regex = new RegExp(escapeRegex(params.q), "i");
    const matchedCustomers =
      user.role === "customer"
        ? []
        : await User.find({ $or: [{ fullName: regex }, { email: regex }] })
            .select("_id")
            .limit(50)
            .lean();

    filter.$or = [
      { orderNumber: regex },
      ...(matchedCustomers.length
        ? [{ customer: { $in: matchedCustomers.map((entry) => entry._id) } }]
        : []),
    ];
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("customer", "fullName email phone")
      .lean(),
    Order.countDocuments(filter),
  ]);

  return ok({
    orders: orders.map(serializeOrder),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
});

export const POST = route(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser(["customer"]);
  enforceRateLimit(`order:${user.id}`, { limit: 15, windowMs: 60 * 60 * 1000 });

  const body = await parseJson(request);
  const data = await parseWith(orderCreateSchema, body);

  const settings = await getSettings();
  const order = await createOrder({ customer: user, payload: data, settings });

  const populated = await Order.findById(order._id).lean();

  await createNotification({
    recipient: user.id,
    title: "Order received",
    message: `Order ${order.orderNumber} is with the kitchen. We will let you know as soon as it is confirmed.`,
    type: "order",
    link: `/customer/orders/${order._id}`,
    email: true,
    emailSubject: `Order ${order.orderNumber} received`,
    emailRows: [
      { label: "Order", value: order.orderNumber },
      { label: "Total", value: formatCurrency(order.totalAmount, settings.currency) },
      { label: "Placed", value: formatDateTime(order.createdAt) },
      { label: "Payment", value: order.paymentMethod.replace(/_/g, " ") },
    ],
  });

  await notifyOperations({
    title: "New order received",
    message: `${order.orderNumber} · ${formatCurrency(order.totalAmount, settings.currency)} · ${order.orderType}`,
    link: "/staff/orders",
    excludeUserId: user.id,
  });

  broadcast("ops", "order:new", {
    id: String(order._id),
    orderNumber: order.orderNumber,
    totalAmount: order.totalAmount,
  });

  return ok({ order: serializeOrder(populated) }, 201);
});
