import { connectDB } from "./mongodb.js";
import Order from "../models/Order.js";
import Reservation from "../models/Reservation.js";
import Review from "../models/Review.js";
import { toDateKey } from "./utils.js";
import { ApiError } from "./api.js";

export const REPORT_TYPES = {
  revenue: {
    label: "Revenue",
    columns: ["Date", "Orders", "Revenue", "Average order"],
  },
  orders: {
    label: "Orders",
    columns: ["Order", "Date", "Customer", "Type", "Status", "Payment", "Total"],
  },
  items: { label: "Food popularity", columns: ["Dish", "Quantity sold", "Revenue"] },
  customers: { label: "Customer activity", columns: ["Customer", "Email", "Orders", "Spent", "Joined"] },
  reservations: {
    label: "Reservations",
    columns: ["Reference", "Date", "Time", "Guest", "Party", "Table", "Status"],
  },
  payments: { label: "Payment methods", columns: ["Method", "Orders", "Amount", "Paid amount"] },
};

export const REPORT_KEYS = Object.keys(REPORT_TYPES);

function parseRange(from, to) {
  const filter = {};
  if (from) filter.$gte = new Date(`${from}T00:00:00.000Z`);
  if (to) filter.$lte = new Date(`${to}T23:59:59.999Z`);
  return Object.keys(filter).length ? filter : undefined;
}

export async function buildReport({ type, from, to }) {
  if (!REPORT_TYPES[type]) throw new ApiError(422, "Choose a valid report type.");
  await connectDB();

  const dateFilter = parseRange(from, to);
  const orderMatch = {};
  if (dateFilter) orderMatch.createdAt = dateFilter;

  if (type === "revenue") {
    const rows = await Order.aggregate([
      { $match: { ...orderMatch, orderStatus: { $ne: "cancelled" } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } },
          orders: { $sum: 1 },
          revenue: { $sum: "$totalAmount" },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    return {
      columns: REPORT_TYPES.revenue.columns,
      rows: rows.map((row) => [
        row._id,
        row.orders,
        Math.round(row.revenue * 100) / 100,
        Math.round((row.revenue / row.orders) * 100) / 100,
      ]),
    };
  }

  if (type === "orders") {
    const orders = await Order.find(orderMatch)
      .sort({ createdAt: -1 })
      .limit(2000)
      .populate("customer", "fullName email")
      .lean();
    return {
      columns: REPORT_TYPES.orders.columns,
      rows: orders.map((order) => [
        order.orderNumber,
        toDateKey(order.createdAt),
        order.customer?.fullName || "Guest",
        order.orderType,
        order.orderStatus,
        `${order.paymentMethod} / ${order.paymentStatus}`,
        order.totalAmount,
      ]),
    };
  }

  if (type === "items") {
    const match = { ...orderMatch, orderStatus: { $ne: "cancelled" } };
    const rows = await Order.aggregate([
      { $match: match },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.name",
          quantity: { $sum: "$items.quantity" },
          revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
        },
      },
      { $sort: { quantity: -1 } },
    ]);
    return {
      columns: REPORT_TYPES.items.columns,
      rows: rows.map((row) => [row._id, row.quantity, Math.round(row.revenue * 100) / 100]),
    };
  }

  if (type === "customers") {
    const match = {};
    if (dateFilter) match.createdAt = dateFilter;
    const rows = await Order.aggregate([
      { $match: { orderStatus: { $ne: "cancelled" } } },
      {
        $group: {
          _id: "$customer",
          orders: { $sum: 1 },
          spent: { $sum: "$totalAmount" },
        },
      },
      { $sort: { spent: -1 } },
      { $limit: 1000 },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      { $match: { "user.role": "customer", ...match } },
    ]);
    return {
      columns: REPORT_TYPES.customers.columns,
      rows: rows.map((row) => [
        row.user.fullName,
        row.user.email,
        row.orders,
        Math.round(row.spent * 100) / 100,
        toDateKey(row.user.createdAt),
      ]),
    };
  }

  if (type === "reservations") {
    const match = {};
    if (dateFilter) match.reservationDate = dateFilter;
    const reservations = await Reservation.find(match)
      .sort({ reservationDate: -1, startTime: -1 })
      .limit(2000)
      .populate("customer", "fullName")
      .populate("table", "tableNumber section")
      .lean();
    return {
      columns: REPORT_TYPES.reservations.columns,
      rows: reservations.map((reservation) => [
        reservation.reservationNumber,
        toDateKey(reservation.reservationDate),
        reservation.startTime,
        reservation.customer?.fullName || "Guest",
        reservation.guestCount,
        reservation.table?.tableNumber || "—",
        reservation.reservationStatus,
      ]),
    };
  }

  // payments
  const rows = await Order.aggregate([
    { $match: { ...orderMatch, orderStatus: { $ne: "cancelled" } } },
    {
      $group: {
        _id: "$paymentMethod",
        orders: { $sum: 1 },
        amount: { $sum: "$totalAmount" },
        paidAmount: {
          $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] },
        },
      },
    },
    { $sort: { amount: -1 } },
  ]);
  return {
    columns: REPORT_TYPES.payments.columns,
    rows: rows.map((row) => [
      row._id,
      row.orders,
      Math.round(row.amount * 100) / 100,
      Math.round(row.paidAmount * 100) / 100,
    ]),
  };
}

export function toCsv(columns, rows) {
  const escape = (value) => {
    const text = String(value ?? "");
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [columns.map(escape).join(","), ...rows.map((row) => row.map(escape).join(","))].join("\n");
}

export async function reviewStats() {
  await connectDB();
  const rows = await Review.aggregate([
    { $match: { isVisible: true } },
    { $group: { _id: null, count: { $sum: 1 }, average: { $avg: "$rating" } } },
  ]);
  return {
    count: rows[0]?.count || 0,
    average: rows[0]?.average ? Math.round(rows[0].average * 10) / 10 : null,
  };
}
