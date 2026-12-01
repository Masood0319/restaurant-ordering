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
import { reviewSchema } from "@/lib/validations/tables";
import { enforceRateLimit } from "@/lib/rate-limit";
import Order from "@/models/Order";
import Review from "@/models/Review";
import MenuItem from "@/models/MenuItem";

export const dynamic = "force-dynamic";

export const GET = route(async (request) => {
  const { searchParams } = new URL(request.url);
  const menuItem = searchParams.get("menuItem");
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit")) || 10));

  await connectDB();
  const filter = { isVisible: true };
  if (menuItem) filter.menuItem = menuItem;

  const reviews = await Review.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate("customer", "fullName profileImage")
    .populate("menuItem", "name")
    .lean();

  const average =
    reviews.length > 0
      ? Math.round((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length) * 10) /
        10
      : null;

  return ok({
    reviews: reviews.map((review) => ({
      id: String(review._id),
      rating: review.rating,
      comment: review.comment,
      customerName: review.customer?.fullName || "A guest",
      dishName: review.menuItem?.name || "",
      createdAt: review.createdAt,
    })),
    average,
    count: reviews.length,
  });
});

export const POST = route(async (request) => {
  assertSameOrigin(request);
  const user = await requireUser(["customer"]);
  enforceRateLimit(`review:${user.id}`, { limit: 10, windowMs: 60 * 60 * 1000 });

  const body = await parseJson(request);
  const data = await parseWith(reviewSchema, body);

  await connectDB();
  const dish = await MenuItem.findById(data.menuItem).select("name").lean();
  if (!dish) throw new ApiError(404, "Dish not found.");

  const eligibleOrder = await Order.findOne({
    customer: user.id,
    orderStatus: "completed",
    "items.menuItem": data.menuItem,
  })
    .select("_id")
    .lean();

  if (!eligibleOrder) {
    throw new ApiError(
      403,
      "Reviews can be left after a completed order that includes this dish."
    );
  }

  const existing = await Review.findOne({ customer: user.id, menuItem: data.menuItem })
    .select("_id")
    .lean();
  if (existing) {
    throw new ApiError(409, "You have already reviewed this dish.");
  }

  const review = await Review.create({
    customer: user.id,
    menuItem: data.menuItem,
    order: eligibleOrder._id,
    rating: data.rating,
    comment: data.comment,
  });

  return ok(
    {
      review: {
        id: String(review._id),
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt,
      },
    },
    201
  );
});
