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
import { categoryUpdateSchema } from "@/lib/validations/menu";
import { slugify } from "@/lib/utils";
import Category from "@/models/Category";
import MenuItem from "@/models/MenuItem";

export const PUT = route(async (request, context) => {
  assertSameOrigin(request);
  await requireUser(["admin"]);

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, "Category not found.");

  const body = await parseJson(request);
  const data = await parseWith(categoryUpdateSchema, body);

  await connectDB();
  const update = { ...data };
  if (data.name) update.slug = slugify(data.name);

  const category = await Category.findByIdAndUpdate(id, update, {
    new: true,
    runValidators: true,
  }).lean();
  if (!category) throw new ApiError(404, "Category not found.");

  return ok({ category: { ...category, _id: String(category._id) } });
});

export const DELETE = route(async (request, context) => {
  assertSameOrigin(request);
  await requireUser(["admin"]);

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, "Category not found.");

  await connectDB();
  const itemCount = await MenuItem.countDocuments({ category: id });
  if (itemCount > 0) {
    throw new ApiError(
      409,
      `This category still has ${itemCount} dish${itemCount === 1 ? "" : "es"}. Move or delete them first.`
    );
  }

  const deleted = await Category.findByIdAndDelete(id);
  if (!deleted) throw new ApiError(404, "Category not found.");

  return ok({ deleted: true });
});
