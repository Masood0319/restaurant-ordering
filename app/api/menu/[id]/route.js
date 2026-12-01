import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getSession, requireUser } from "@/lib/auth";
import {
  ApiError,
  assertSameOrigin,
  ok,
  parseJson,
  parseWith,
  route,
} from "@/lib/api";
import { menuItemUpdateSchema } from "@/lib/validations/menu";
import { getMenuItemDetail } from "@/lib/queries";
import MenuItem from "@/models/MenuItem";
import Category from "@/models/Category";
import Order from "@/models/Order";
import Review from "@/models/Review";
import { broadcast } from "@/lib/realtime";

export const dynamic = "force-dynamic";

export const GET = route(async (request, context) => {
  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, "Dish not found.");

  const detail = await getMenuItemDetail(id);
  if (!detail) throw new ApiError(404, "Dish not found.");

  let canReview = false;
  let hasReviewed = false;
  const session = await getSession();
  if (session) {
    await connectDB();
    const [completedOrder, existingReview] = await Promise.all([
      Order.exists({
        customer: session.id,
        orderStatus: "completed",
        "items.menuItem": id,
      }),
      Review.exists({ customer: session.id, menuItem: id }),
    ]);
    canReview = Boolean(completedOrder) && !existingReview;
    hasReviewed = Boolean(existingReview);
  }

  return ok({ ...detail, canReview, hasReviewed, authenticated: Boolean(session) });
});

export const PUT = route(async (request, context) => {
  assertSameOrigin(request);
  await requireUser(["admin"]);

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, "Dish not found.");

  const body = await parseJson(request);
  const data = await parseWith(menuItemUpdateSchema, body);

  await connectDB();
  if (data.category) {
    const category = await Category.findById(data.category).select("_id").lean();
    if (!category) throw new ApiError(422, "Choose an existing category.");
  }

  const updated = await MenuItem.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  })
    .populate("category", "name slug")
    .lean();

  if (!updated) throw new ApiError(404, "Dish not found.");

  broadcast("global", "menu:updated", { action: "updated", id });

  return ok({ item: { ...updated, _id: String(updated._id) } });
});

export const DELETE = route(async (request, context) => {
  assertSameOrigin(request);
  await requireUser(["admin"]);

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, "Dish not found.");

  await connectDB();
  const deleted = await MenuItem.findByIdAndDelete(id);
  if (!deleted) throw new ApiError(404, "Dish not found.");

  await Review.deleteMany({ menuItem: id });
  broadcast("global", "menu:updated", { action: "deleted", id });

  return ok({ deleted: true });
});
