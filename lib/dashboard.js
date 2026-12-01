import { connectDB } from "./mongodb.js";
import Order from "../models/Order.js";
import Reservation from "../models/Reservation.js";
import RestaurantTable from "../models/RestaurantTable.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import Review from "../models/Review.js";
import { toDateKey } from "./utils.js";

function startOfTodayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function fillDailySeries(rows, days) {
  const map = new Map(rows.map((row) => [row._id, row]));
  const series = [];
  const today = startOfTodayUtc();
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - offset);
    const key = toDateKey(date);
    const row = map.get(key);
    series.push({
      date: key,
      label: new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }).format(date),
      revenue: Math.round((row?.revenue || 0) * 100) / 100,
      orders: row?.orders || 0,
    });
  }
  return series;
}

function bucketWeekly(daily) {
  const weeks = [];
  for (let index = daily.length - 7; index >= 0; index -= 7) {
    if (index < 0) break;
    const slice = daily.slice(index, index + 7);
    weeks.push({
      label: `Week of ${slice[0].label}`,
      revenue: Math.round(slice.reduce((sum, day) => sum + day.revenue, 0) * 100) / 100,
      orders: slice.reduce((sum, day) => sum + day.orders, 0),
    });
  }
  return weeks.reverse();
}

function bucketMonthly(daily) {
  const months = new Map();
  for (const day of daily) {
    const key = day.date.slice(0, 7);
    const entry = months.get(key) || { label: key, revenue: 0, orders: 0 };
    entry.revenue += day.revenue;
    entry.orders += day.orders;
    months.set(key, entry);
  }
  return [...months.values()].map((month) => ({
    ...month,
    label: new Intl.DateTimeFormat("en-US", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${month.label}-01T00:00:00.000Z`)),
    revenue: Math.round(month.revenue * 100) / 100,
  }));
}

export async function getAdminDashboard({ days = 30 } = {}) {
  await connectDB();
  const rangeDays = Math.min(365, Math.max(7, Number(days) || 30));
  const today = startOfTodayUtc();
  const seriesStart = new Date(today);
  seriesStart.setUTCDate(seriesStart.getUTCDate() - Math.max(rangeDays, 210));

  const [
    orderStats,
    customerCount,
    reservationStats,
    availableTables,
    dailyRows,
    statusBreakdown,
    popularItems,
    reservationDaily,
    recentOrders,
    upcomingReservations,
    reviews,
  ] = await Promise.all([
    Order.aggregate([
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [{ $ne: ["$orderStatus", "cancelled"] }, "$totalAmount", 0],
            },
          },
          pendingOrders: {
            $sum: { $cond: [{ $eq: ["$orderStatus", "pending"] }, 1, 0] },
          },
          activeOrders: {
            $sum: {
              $cond: [
                {
                  $in: [
                    "$orderStatus",
                    ["pending", "confirmed", "preparing", "ready", "out_for_delivery"],
                  ],
                },
                1,
                0,
              ],
            },
          },
          completedOrders: {
            $sum: { $cond: [{ $eq: ["$orderStatus", "completed"] }, 1, 0] },
          },
          paidRevenue: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] },
          },
        },
      },
    ]),
    User.countDocuments({ role: "customer" }),
    Reservation.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          pending: {
            $sum: { $cond: [{ $eq: ["$reservationStatus", "pending"] }, 1, 0] },
          },
          confirmed: {
            $sum: { $cond: [{ $eq: ["$reservationStatus", "confirmed"] }, 1, 0] },
          },
        },
      },
    ]),
    RestaurantTable.countDocuments({ isActive: true, status: "available" }),
    Order.aggregate([
      {
        $match: {
          orderStatus: { $ne: "cancelled" },
          createdAt: { $gte: seriesStart },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } },
          revenue: { $sum: "$totalAmount" },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $group: { _id: "$orderStatus", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Order.aggregate([
      { $match: { orderStatus: { $ne: "cancelled" } } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.name",
          quantity: { $sum: "$items.quantity" },
          revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
        },
      },
      { $sort: { quantity: -1 } },
      { $limit: 6 },
    ]),
    Reservation.aggregate([
      {
        $match: {
          reservationStatus: { $in: ["pending", "confirmed", "completed"] },
          createdAt: { $gte: new Date(Date.now() - 14 * 86400000) },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$reservationDate", timezone: "UTC" },
          },
          count: { $sum: 1 },
          guests: { $sum: "$guestCount" },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .populate("customer", "fullName email")
      .lean(),
    Reservation.find({
      reservationDate: { $gte: today },
      reservationStatus: { $in: ["pending", "confirmed"] },
    })
      .sort({ reservationDate: 1, startTime: 1 })
      .limit(6)
      .populate("customer", "fullName email phone")
      .populate("table", "tableNumber capacity section")
      .lean(),
    Review.find({ isVisible: true }).sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  const stats = orderStats[0] || {
    totalOrders: 0,
    revenue: 0,
    pendingOrders: 0,
    activeOrders: 0,
    completedOrders: 0,
    paidRevenue: 0,
  };

  const dailyAll = fillDailySeries(dailyRows, Math.max(rangeDays, 210));

  return {
    key: "admin",
    stats: {
      totalRevenue: Math.round((stats.revenue || 0) * 100) / 100,
      paidRevenue: Math.round((stats.paidRevenue || 0) * 100) / 100,
      totalOrders: stats.totalOrders || 0,
      pendingOrders: stats.pendingOrders || 0,
      activeOrders: stats.activeOrders || 0,
      completedOrders: stats.completedOrders || 0,
      customers: customerCount || 0,
      totalReservations: reservationStats[0]?.total || 0,
      pendingReservations: reservationStats[0]?.pending || 0,
      confirmedReservations: reservationStats[0]?.confirmed || 0,
      availableTables: availableTables || 0,
      reviews: reviews.length,
    },
    revenueDaily: dailyAll.slice(-rangeDays),
    revenueWeekly: bucketWeekly(dailyAll),
    revenueMonthly: bucketMonthly(dailyAll),
    orderStatusBreakdown: statusBreakdown.map((row) => ({
      status: row._id,
      count: row.count,
    })),
    popularItems: popularItems.map((row) => ({
      name: row._id,
      quantity: row.quantity,
      revenue: Math.round(row.revenue * 100) / 100,
    })),
    reservationTrend: reservationDaily.map((row) => ({
      date: row._id,
      reservations: row.count,
      guests: row.guests,
    })),
    recentOrders: recentOrders.map((order) => ({
      id: String(order._id),
      orderNumber: order.orderNumber,
      customerName: order.customer?.fullName || "Guest",
      totalAmount: order.totalAmount,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      createdAt: order.createdAt,
    })),
    upcomingReservations: upcomingReservations.map((reservation) => ({
      id: String(reservation._id),
      reservationNumber: reservation.reservationNumber,
      guestName: reservation.customer?.fullName || "Guest",
      phone: reservation.customer?.phone || reservation.contactPhone,
      reservationDate: toDateKey(reservation.reservationDate),
      startTime: reservation.startTime,
      guestCount: reservation.guestCount,
      tableNumber: reservation.table?.tableNumber || "—",
      section: reservation.table?.section || "",
      reservationStatus: reservation.reservationStatus,
    })),
    reviews: reviews.map((review) => ({
      id: String(review._id),
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
    })),
  };
}

export async function getStaffDashboard() {
  await connectDB();
  const today = startOfTodayUtc();
  const tomorrow = new Date(today);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

  const [incoming, preparing, ready, todayReservations, tables, recentReservations] =
    await Promise.all([
      Order.find({ orderStatus: { $in: ["pending", "confirmed"] } })
        .sort({ createdAt: 1 })
        .limit(12)
        .populate("customer", "fullName phone")
        .lean(),
      Order.countDocuments({ orderStatus: "preparing" }),
      Order.countDocuments({ orderStatus: "ready" }),
      Reservation.find({
        reservationDate: { $gte: today, $lt: tomorrow },
        reservationStatus: { $in: ["pending", "confirmed"] },
      })
        .sort({ startTime: 1 })
        .populate("customer", "fullName phone")
        .populate("table", "tableNumber capacity section")
        .lean(),
      RestaurantTable.find({ isActive: true }).sort({ tableNumber: 1 }).lean(),
      Reservation.find({
        reservationDate: { $gte: today },
        reservationStatus: { $in: ["pending", "confirmed"] },
      })
        .sort({ reservationDate: 1, startTime: 1 })
        .limit(8)
        .populate("customer", "fullName phone")
        .populate("table", "tableNumber capacity section")
        .lean(),
    ]);

  return {
    key: "staff",
    stats: {
      incomingOrders: incoming.length,
      preparingOrders: preparing,
      readyOrders: ready,
      todayReservations: todayReservations.length,
      availableTables: tables.filter((table) => table.status === "available").length,
      occupiedTables: tables.filter((table) => table.status === "occupied").length,
      totalTables: tables.length,
    },
    incomingOrders: incoming.map((order) => ({
      id: String(order._id),
      orderNumber: order.orderNumber,
      customerName: order.customer?.fullName || "Guest",
      phone: order.contactPhone,
      orderType: order.orderType,
      totalAmount: order.totalAmount,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      createdAt: order.createdAt,
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    })),
    todayReservations: todayReservations.map((reservation) => ({
      id: String(reservation._id),
      reservationNumber: reservation.reservationNumber,
      guestName: reservation.customer?.fullName || "Guest",
      phone: reservation.customer?.phone || reservation.contactPhone,
      startTime: reservation.startTime,
      guestCount: reservation.guestCount,
      tableNumber: reservation.table?.tableNumber || "—",
      section: reservation.table?.section || "",
      reservationStatus: reservation.reservationStatus,
      specialRequests: reservation.specialRequests || "",
    })),
    upcomingReservations: recentReservations.map((reservation) => ({
      id: String(reservation._id),
      reservationDate: toDateKey(reservation.reservationDate),
      startTime: reservation.startTime,
      guestName: reservation.customer?.fullName || "Guest",
      guestCount: reservation.guestCount,
      tableNumber: reservation.table?.tableNumber || "—",
      reservationStatus: reservation.reservationStatus,
    })),
    tables: tables.map((table) => ({
      id: String(table._id),
      tableNumber: table.tableNumber,
      capacity: table.capacity,
      section: table.section,
      status: table.status,
    })),
  };
}

export async function getCustomerDashboard(customerId) {
  await connectDB();
  const today = startOfTodayUtc();

  const [
    orderStats,
    recentOrders,
    upcomingReservations,
    pastReservations,
    unreadNotifications,
    reviews,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { customer: customerId } },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalSpent: {
            $sum: {
              $cond: [
                { $in: ["$orderStatus", ["completed", "ready", "out_for_delivery"]] },
                "$totalAmount",
                0,
              ],
            },
          },
          activeOrders: {
            $sum: {
              $cond: [
                {
                  $in: [
                    "$orderStatus",
                    ["pending", "confirmed", "preparing", "ready", "out_for_delivery"],
                  ],
                },
                1,
                0,
              ],
            },
          },
          completedOrders: {
            $sum: { $cond: [{ $eq: ["$orderStatus", "completed"] }, 1, 0] },
          },
        },
      },
    ]),
    Order.find({ customer: customerId }).sort({ createdAt: -1 }).limit(5).lean(),
    Reservation.find({
      customer: customerId,
      reservationDate: { $gte: today },
      reservationStatus: { $in: ["pending", "confirmed"] },
    })
      .sort({ reservationDate: 1, startTime: 1 })
      .limit(3)
      .populate("table", "tableNumber capacity section")
      .lean(),
    Reservation.find({ customer: customerId, reservationDate: { $lt: today } })
      .sort({ reservationDate: -1 })
      .limit(3)
      .populate("table", "tableNumber capacity section")
      .lean(),
    Notification.countDocuments({ recipient: customerId, isRead: false }),
    Review.countDocuments({ customer: customerId }),
  ]);

  const stats = orderStats[0] || {
    totalOrders: 0,
    totalSpent: 0,
    activeOrders: 0,
    completedOrders: 0,
  };

  return {
    key: "customer",
    stats: {
      totalOrders: stats.totalOrders || 0,
      totalSpent: Math.round((stats.totalSpent || 0) * 100) / 100,
      activeOrders: stats.activeOrders || 0,
      completedOrders: stats.completedOrders || 0,
      upcomingReservations: upcomingReservations.length,
      unreadNotifications: unreadNotifications || 0,
      reviews: reviews || 0,
    },
    recentOrders: recentOrders.map((order) => ({
      id: String(order._id),
      orderNumber: order.orderNumber,
      totalAmount: order.totalAmount,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      orderType: order.orderType,
      createdAt: order.createdAt,
      items: order.items.map((item) => ({ name: item.name, quantity: item.quantity })),
    })),
    upcomingReservations: upcomingReservations.map((reservation) => ({
      id: String(reservation._id),
      reservationNumber: reservation.reservationNumber,
      reservationDate: toDateKey(reservation.reservationDate),
      startTime: reservation.startTime,
      guestCount: reservation.guestCount,
      tableNumber: reservation.table?.tableNumber || "—",
      section: reservation.table?.section || "",
      reservationStatus: reservation.reservationStatus,
    })),
    pastReservations: pastReservations.map((reservation) => ({
      id: String(reservation._id),
      reservationNumber: reservation.reservationNumber,
      reservationDate: toDateKey(reservation.reservationDate),
      startTime: reservation.startTime,
      guestCount: reservation.guestCount,
      reservationStatus: reservation.reservationStatus,
    })),
  };
}
