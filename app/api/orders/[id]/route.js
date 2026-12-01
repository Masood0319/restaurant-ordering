import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth";
import {
  ApiError,
  assertSameOrigin,
  ok,
  parseJson,
  parseWith,
  route,
} from "@/lib/api";
import { orderStatusUpdateSchema } from "@/lib/validations/orders";
import {
  assertOrderTransition,
  canCustomerCancel,
  serializeOrder,
} from "@/lib/orders";
import { createNotification, notifyOperations } from "@/lib/notify";
import { broadcast } from "@/lib/realtime";
import { ORDER_STATUS_LABELS, formatCurrency } from "@/lib/utils";
import Order from "@/models/Order";
import Payment from "@/models/Payment";

export const dynamic = "force-dynamic";

async function loadOrder(id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, "Order not found.");
  await connectDB();
  const order = await Order.findById(id).populate("customer", "fullName email phone");
  if (!order) throw new ApiError(404, "Order not found.");
  return order;
}

export const GET = route(async (request, context) => {
  const user = await requireUser();
  const { id } = await context.params;
  const order = await loadOrder(id);

  const ownerId = String(order.customer?._id || order.customer);
  if (user.role === "customer" && ownerId !== user.id) {
    throw new ApiError(403, "You can only view your own orders.");
  }

  return ok({
    order: serializeOrder(order.toObject()),
    canCancel: user.role === "customer" && canCustomerCancel(order),
    permissions: {
      canUpdateStatus: user.role === "admin" || user.role === "staff",
      canCancel:
        (user.role === "admin" && order.orderStatus !== "cancelled") ||
        (user.role === "staff" && order.orderStatus === "pending"),
    },
  });
});

const CUSTOMER_MESSAGES = {
  confirmed: {
    title: "Order confirmed",
    message: (order) => `Order ${order.orderNumber} is confirmed and joining the kitchen queue.`,
  },
  preparing: {
    title: "Your food is being prepared",
    message: (order) => `Our chefs are cooking order ${order.orderNumber} right now.`,
  },
  ready: {
    title: "Order ready",
    message: (order) =>
      order.orderType === "delivery"
        ? `Order ${order.orderNumber} is packed and waiting for the driver.`
        : `Order ${order.orderNumber} is ready to collect.`,
  },
  out_for_delivery: {
    title: "On the way",
    message: (order) => `Order ${order.orderNumber} has left the restaurant and is on its way.`,
  },
  completed: {
    title: "Order completed",
    message: (order) => `Order ${order.orderNumber} is complete. We hope you enjoyed it.`,
  },
  cancelled: {
    title: "Order cancelled",
    message: (order) => `Order ${order.orderNumber} has been cancelled.`,
  },
};

export const PATCH = route(async (request, context) => {
  assertSameOrigin(request);
  const user = await requireUser();
  const { id } = await context.params;
  const order = await loadOrder(id);

  const body = await parseJson(request);
  const data = await parseWith(orderStatusUpdateSchema, body);

  if (!data.orderStatus) {
    throw new ApiError(422, "Choose the status to move this order to.");
  }

  const ownerId = String(order.customer?._id || order.customer);
  const isOwner = ownerId === user.id;

  if (user.role === "customer") {
    if (!isOwner) throw new ApiError(403, "You can only manage your own orders.");
    if (data.orderStatus !== "cancelled") {
      throw new ApiError(403, "You can only cancel your own order.");
    }
    if (!canCustomerCancel(order)) {
      throw new ApiError(
        422,
        "This order can no longer be cancelled online. Please call the restaurant."
      );
    }
  }

  if (
    user.role === "staff" &&
    data.orderStatus === "cancelled" &&
    order.orderStatus !== "pending"
  ) {
    throw new ApiError(
      403,
      "Staff can only cancel orders that have not been confirmed yet. Please ask a manager."
    );
  }

  assertOrderTransition(order.orderStatus, data.orderStatus);

  const previousStatus = order.orderStatus;
  order.orderStatus = data.orderStatus;
  order.statusHistory.push({
    status: data.orderStatus,
    by: user.id,
    note: data.note || data.cancelledReason || "",
  });

  if (data.orderStatus === "cancelled") {
    order.cancelledReason = data.cancelledReason || data.note || "Cancelled";
  }

  if (
    data.orderStatus === "completed" &&
    ["cash", "pay_at_restaurant"].includes(order.paymentMethod) &&
    order.paymentStatus !== "paid"
  ) {
    order.paymentStatus = "paid";
    await Payment.findOneAndUpdate(
      { order: order._id },
      {
        paymentStatus: "paid",
        paidAt: new Date(),
        transactionReference: order.orderNumber,
      }
    );
  }

  await order.save();

  const populated = await Order.findById(order._id)
    .populate("customer", "fullName email phone")
    .lean();

  const template = CUSTOMER_MESSAGES[data.orderStatus];
  if (template) {
    await createNotification({
      recipient: ownerId,
      title: template.title,
      message: template.message(populated),
      type: "order",
      link: `/customer/orders/${order._id}`,
      email: ["confirmed", "ready", "completed", "cancelled"].includes(data.orderStatus),
      emailSubject: `${template.title} · ${order.orderNumber}`,
      emailRows: [
        { label: "Order", value: order.orderNumber },
        { label: "Status", value: ORDER_STATUS_LABELS[data.orderStatus] },
        { label: "Total", value: formatCurrency(order.totalAmount) },
      ],
    });
  }

  if (isOwner && data.orderStatus === "cancelled") {
    await notifyOperations({
      title: "Order cancelled by customer",
      message: `${order.orderNumber} was cancelled by ${user.fullName}.`,
      link: "/admin/orders",
      excludeUserId: user.id,
    });
  }

  broadcast("ops", "order:status", {
    id: String(order._id),
    orderNumber: order.orderNumber,
    from: previousStatus,
    to: data.orderStatus,
  });
  broadcast(`user:${ownerId}`, "order:status", {
    id: String(order._id),
    orderStatus: data.orderStatus,
  });

  return ok({ order: serializeOrder(populated) });
});
