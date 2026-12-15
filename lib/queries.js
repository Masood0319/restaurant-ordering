import { connectDB } from "./mongodb.js";
import Category from "../models/Category.js";
import MenuItem from "../models/MenuItem.js";
import Order from "../models/Order.js";
import Review from "../models/Review.js";
import { ensureDefaultMenu } from "./default-menu.js";
import { toDateKey } from "./utils.js";

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listCategories({ includeInactive = false } = {}) {
  await connectDB();
  await ensureDefaultMenu();
  const filter = includeInactive ? {} : { isActive: true };
  const categories = await Category.find(filter).sort({ sortOrder: 1, name: 1 }).lean();

  const counts = await MenuItem.aggregate([
    { $match: { isAvailable: true } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((row) => [String(row._id), row.count]));

  return categories.map((category) => ({
    ...category,
    _id: String(category._id),
    itemCount: countMap.get(String(category._id)) || 0,
  }));
}

export async function listMenuItems(params = {}) {
  await connectDB();
  await ensureDefaultMenu();

  const filter = {};
  if (params.q) {
    const pattern = new RegExp(escapeRegex(params.q), "i");
    filter.$or = [{ name: pattern }, { description: pattern }];
  }
  if (params.category) {
    const category = await Category.findOne({
      $or: [
        { slug: String(params.category).toLowerCase() },
        { name: new RegExp(`^${escapeRegex(params.category)}$`, "i") },
      ],
    })
      .select("_id")
      .lean();
    if (!category) {
      return {
        items: [],
        total: 0,
        page: 1,
        limit: params.limit || 12,
        pages: 0,
        categories: await listCategories(),
      };
    }
    filter.category = category._id;
  }
  if (params.minPrice !== undefined && params.minPrice !== null && params.minPrice !== "") {
    filter.price = { ...(filter.price || {}), $gte: Number(params.minPrice) };
  }
  if (params.maxPrice !== undefined && params.maxPrice !== null && params.maxPrice !== "") {
    filter.price = { ...(filter.price || {}), $lte: Number(params.maxPrice) };
  }
  if (params.vegetarian === "true") filter.isVegetarian = true;
  if (params.vegetarian === "false") filter.isVegetarian = false;
  if (params.available !== "all") filter.isAvailable = params.available !== "false";

  const sortMap = {
    popular: { popularity: -1, name: 1 },
    "price-asc": { price: 1 },
    "price-desc": { price: -1 },
    newest: { createdAt: -1 },
    name: { name: 1 },
  };
  const sort = sortMap[params.sort] || sortMap.popular;

  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(48, Math.max(1, Number(params.limit) || 12));

  const [items, total, categories] = await Promise.all([
    MenuItem.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("category", "name slug")
      .lean(),
    MenuItem.countDocuments(filter),
    listCategories(),
  ]);

  return {
    items: items.map((item) => ({
      ...item,
      _id: String(item._id),
      category: item.category
        ? {
            _id: String(item.category._id),
            name: item.category.name,
            slug: item.category.slug,
          }
        : null,
    })),
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
    categories,
  };
}

export async function getMenuItemDetail(id) {
  await connectDB();
  const item = await MenuItem.findById(id)
    .populate("category", "name slug description")
    .lean();
  if (!item) return null;

  const [reviews, related, bestSellers] = await Promise.all([
    Review.find({ menuItem: item._id, isVisible: true })
      .sort({ createdAt: -1 })
      .limit(8)
      .populate("customer", "fullName profileImage")
      .lean(),
    MenuItem.find({
      _id: { $ne: item._id },
      category: item.category?._id,
      isAvailable: true,
    })
      .limit(3)
      .lean(),
    Order.aggregate([
      { $match: { orderStatus: { $ne: "cancelled" } } },
      { $unwind: "$items" },
      { $match: { "items.menuItem": item._id } },
      { $group: { _id: null, quantity: { $sum: "$items.quantity" } } },
    ]),
  ]);

  const ratingAverage =
    reviews.length > 0
      ? Math.round((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length) * 10) /
        10
      : null;

  return {
    item: {
      ...item,
      _id: String(item._id),
      category: item.category
        ? {
            _id: String(item.category._id),
            name: item.category.name,
            slug: item.category.slug,
          }
        : null,
    },
    reviews: reviews.map((review) => ({
      id: String(review._id),
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
      customerName: review.customer?.fullName || "A guest",
      customerImage: review.customer?.profileImage || "",
    })),
    ratingAverage,
    reviewCount: reviews.length,
    timesOrdered: bestSellers[0]?.quantity || 0,
    related: related.map((entry) => ({
      ...entry,
      _id: String(entry._id),
      category: item.category?._id || null,
    })),
  };
}

export async function getBestSellerIds(limit = 6) {
  await connectDB();
  const rows = await Order.aggregate([
    { $match: { orderStatus: { $ne: "cancelled" } } },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.menuItem",
        quantity: { $sum: "$items.quantity" },
      },
    },
    { $sort: { quantity: -1 } },
    { $limit: limit },
  ]);
  return rows;
}

export async function getTestimonials(limit = 6) {
  await connectDB();
  const reviews = await Review.find({ isVisible: true, rating: { $gte: 4 } })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate("customer", "fullName profileImage")
    .populate("menuItem", "name")
    .lean();

  return reviews.map((review) => ({
    id: String(review._id),
    rating: review.rating,
    comment: review.comment,
    customerName: review.customer?.fullName || "A guest",
    customerImage: review.customer?.profileImage || "",
    dishName: review.menuItem?.name || "",
    date: toDateKey(review.createdAt),
  }));
}
