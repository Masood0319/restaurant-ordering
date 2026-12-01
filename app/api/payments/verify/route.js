import { connectDB } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth";
import {
  ApiError,
  assertSameOrigin,
  ok,
  parseWith,
  route,
} from "@/lib/api";
import { paymentVerifySchema } from "@/lib/validations/orders";
import { isStripeConfigured, retrieveStripeSession } from "@/lib/stripe";
import { createNotification } from "@/lib/notify";
import { broadcast } from "@/lib/realtime";
import { serializeOrder } from "@/lib/orders";
import { formatCurrency } from "@/lib/utils";
import Order from "@/models/Order";
import Payment from "@/models/Payment";

export const dynamic = "force-dynamic";

export const GET = route(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser(["customer"]);

  const { searchParams } = new URL(request.url);
  const data = await parseWith(paymentVerifySchema, Object.fromEntries(searchParams));

  if (!isStripeConfigured()) {
    throw new ApiError(503, "Online card payments are not configured.");
  }

  await connectDB();
  const order = await Order.findOne({ _id: data.orderId, customer: user.id });
  if (!order) throw new ApiError(404, "Order not found.");

  if (order.paymentStatus === "paid") {
    return ok({ paid: true, alreadyPaid: true, order: serializeOrder(order.toObject()) });
  }

  const session = await retrieveStripeSession(data.sessionId);

  const matchesOrder = String(session?.metadata?.orderId || "") === String(order._id);
  const amountMatches =
    Number(session?.amount_total) === Math.round(Number(order.totalAmount) * 100);
  const currencyMatches =
    String(session?.currency || "").toUpperCase() === "USD";

  if (!matchesOrder || !amountMatches || !currencyMatches) {
    throw new ApiError(400, "This payment does not match the order.");
  }

  if (session.payment_status !== "paid") {
    return ok({ paid: false, status: session.payment_status, order: serializeOrder(order.toObject()) });
  }

  order.paymentStatus = "paid";
  await order.save();

  await Payment.findOneAndUpdate(
    { order: order._id },
    {
      paymentStatus: "paid",
      paidAt: new Date(),
      provider: "stripe",
      transactionReference: session.payment_intent || session.id,
      metadata: { checkoutSessionId: session.id, paymentStatus: session.payment_status },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await createNotification({
    recipient: user.id,
    title: "Payment received",
    message: `We received ${formatCurrency(order.totalAmount)} for order ${order.orderNumber}.`,
    type: "order",
    link: `/customer/orders/${order._id}`,
    email: true,
    emailSubject: `Payment received · ${order.orderNumber}`,
  });

  broadcast("ops", "order:paid", { id: String(order._id) });

  return ok({ paid: true, order: serializeOrder(order.toObject()) });
});
