import { z } from "zod";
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
import { objectIdSchema } from "@/lib/validations/menu";
import { createStripeCheckoutSession, isStripeConfigured } from "@/lib/stripe";
import Order from "@/models/Order";
import Payment from "@/models/Payment";

const schema = z.object({ orderId: objectIdSchema });

export const POST = route(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser(["customer"]);

  const body = await parseJson(request);
  const data = await parseWith(schema, body);

  if (!isStripeConfigured()) {
    throw new ApiError(
      503,
      "Online card payments are not configured. Choose cash on delivery or pay at the restaurant."
    );
  }

  if (!mongoose.isValidObjectId(data.orderId)) throw new ApiError(404, "Order not found.");

  await connectDB();
  const order = await Order.findOne({ _id: data.orderId, customer: user.id });
  if (!order) throw new ApiError(404, "Order not found.");

  if (order.paymentMethod !== "online") {
    throw new ApiError(422, "This order is not set up for online payment.");
  }
  if (order.paymentStatus === "paid") {
    throw new ApiError(409, "This order has already been paid.");
  }
  if (order.orderStatus === "cancelled") {
    throw new ApiError(422, "Cancelled orders cannot be paid online.");
  }

  const session = await createStripeCheckoutSession({ order, customer: user, request });

  await Payment.findOneAndUpdate(
    { order: order._id },
    {
      provider: "stripe",
      transactionReference: session.id,
      metadata: { checkoutSessionId: session.id, status: session.status },
    }
  );

  return ok({ url: session.url, sessionId: session.id });
});
