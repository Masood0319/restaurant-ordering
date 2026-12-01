import { ApiError } from "./api.js";
import { connectDB } from "./mongodb.js";
import MenuItem from "../models/MenuItem.js";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import { calculateTotals } from "./pricing.js";
import { generateReference } from "./codes.js";
import { toDateKey } from "./utils.js";

const ALLOWED_TRANSITIONS = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["out_for_delivery", "completed", "cancelled"],
  out_for_delivery: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export function assertOrderTransition(current, next) {
  if (current === next) return;
  const allowed = ALLOWED_TRANSITIONS[current] || [];
  if (!allowed.includes(next)) {
    throw new ApiError(
      422,
      `An order that is ${current.replace(/_/g, " ")} cannot move to ${next
        .replace(/_/g, " ")
        .replace("out for delivery", "out for delivery")}.`
    );
  }
}

export function canCustomerCancel(order) {
  return ["pending", "confirmed"].includes(order.orderStatus);
}

/**
 * Prices always come from MongoDB. The client only sends dish ids + quantities.
 */
export async function createOrder({ customer, payload, settings }) {
  await connectDB();

  const quantities = new Map();
  for (const line of payload.items) {
    quantities.set(line.menuItem, (quantities.get(line.menuItem) || 0) + line.quantity);
  }

  const menuItems = await MenuItem.find({ _id: { $in: [...quantities.keys()] } })
    .select("name price image isAvailable preparationTime")
    .lean();

  if (menuItems.length !== quantities.size) {
    throw new ApiError(422, "One of the dishes in your basket is no longer on the menu.");
  }

  const items = [];
  for (const [menuItemId, quantity] of quantities.entries()) {
    const dish = menuItems.find((entry) => String(entry._id) === menuItemId);
    if (!dish.isAvailable) {
      throw new ApiError(409, `${dish.name} is currently unavailable. Please remove it to continue.`);
    }
    items.push({
      menuItem: dish._id,
      name: dish.name,
      price: dish.price,
      quantity,
      image: dish.image || "",
    });
  }

  if (payload.paymentMethod === "online" && !process.env.STRIPE_SECRET_KEY) {
    throw new ApiError(
      503,
      "Online card payments are not configured on this deployment. Choose cash or pay at the restaurant."
    );
  }

  const totals = calculateTotals({
    items,
    orderType: payload.orderType,
    taxRate: settings.taxRate,
    deliveryFee: settings.deliveryFee,
    freeDeliveryThreshold: settings.freeDeliveryThreshold,
  });

  const longestPrep = Math.max(
    ...menuItems.map((dish) => Number(dish.preparationTime) || 20),
    20
  );

  let order;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      order = await Order.create({
        orderNumber: generateReference("ORD"),
        customer: customer.id,
        items,
        ...totals,
        orderType: payload.orderType,
        deliveryAddress:
          payload.orderType === "delivery" ? payload.deliveryAddress || {} : {},
        contactPhone: payload.contactPhone,
        specialInstructions: payload.specialInstructions || "",
        paymentMethod: payload.paymentMethod,
        paymentStatus: "unpaid",
        orderStatus: "pending",
        statusHistory: [{ status: "pending", by: customer.id, note: "Order placed" }],
        estimatedReadyAt: new Date(Date.now() + (longestPrep + 15) * 60 * 1000),
      });
      break;
    } catch (error) {
      if (error?.code === 11000 && attempt < 4) continue;
      throw error;
    }
  }

  await Payment.create({
    order: order._id,
    customer: customer.id,
    amount: totals.totalAmount,
    currency: settings.currency || "USD",
    paymentMethod: payload.paymentMethod,
    provider: payload.paymentMethod === "online" ? "stripe" : "manual",
    paymentStatus: "unpaid",
  });

  await MenuItem.updateMany(
    { _id: { $in: items.map((item) => item.menuItem) } },
    { $inc: { popularity: 1 } }
  );

  return order;
}

export function serializeOrder(order) {
  const customerDoc = order.customer && order.customer.fullName !== undefined
    ? order.customer
    : null;

  return {
    id: String(order._id || order.id),
    orderNumber: order.orderNumber,
    customer: customerDoc
      ? {
          id: String(customerDoc._id),
          fullName: customerDoc.fullName,
          email: customerDoc.email,
          phone: customerDoc.phone || "",
        }
      : null,
    items: (order.items || []).map((item) => ({
      menuItem: String(item.menuItem?._id || item.menuItem),
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      image: item.image || "",
    })),
    subtotal: order.subtotal,
    tax: order.tax,
    deliveryFee: order.deliveryFee,
    totalAmount: order.totalAmount,
    orderType: order.orderType,
    deliveryAddress: order.deliveryAddress || {},
    contactPhone: order.contactPhone,
    specialInstructions: order.specialInstructions || "",
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    orderStatus: order.orderStatus,
    statusHistory: (order.statusHistory || []).map((entry) => ({
      status: entry.status,
      at: entry.at,
      note: entry.note || "",
    })),
    estimatedReadyAt: order.estimatedReadyAt,
    cancelledReason: order.cancelledReason || "",
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

export function orderDateFilter({ from, to }) {
  const filter = {};
  if (from) filter.$gte = new Date(`${from}T00:00:00.000Z`);
  if (to) filter.$lte = new Date(`${to}T23:59:59.999Z`);
  return Object.keys(filter).length ? filter : undefined;
}

export { toDateKey };
