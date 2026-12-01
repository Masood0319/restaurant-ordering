import { connectDB } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth";
import {
  ApiError,
  assertSameOrigin,
  ok,
  parseJson,
  parsePagination,
  parseWith,
  route,
} from "@/lib/api";
import { menuItemSchema, menuQuerySchema } from "@/lib/validations/menu";
import { listMenuItems } from "@/lib/queries";
import MenuItem from "@/models/MenuItem";
import Category from "@/models/Category";
import { broadcast } from "@/lib/realtime";

export const GET = route(async (request) => {
  const { searchParams } = new URL(request.url);
  const params = await parseWith(menuQuerySchema, Object.fromEntries(searchParams));
  const { page, limit } = parsePagination(searchParams, { defaultLimit: 12, maxLimit: 48 });

  const result = await listMenuItems({ ...params, page, limit });
  return ok(result);
});

export const POST = route(async (request) => {
  assertSameOrigin(request);
  await requireUser(["admin"]);

  const body = await parseJson(request);
  const data = await parseWith(menuItemSchema, body);

  await connectDB();
  const category = await Category.findById(data.category).select("_id").lean();
  if (!category) throw new ApiError(422, "Choose an existing category.");

  const item = await MenuItem.create(data);
  const populated = await MenuItem.findById(item._id)
    .populate("category", "name slug")
    .lean();

  broadcast("global", "menu:updated", { action: "created", id: String(item._id) });

  return ok({ item: { ...populated, _id: String(populated._id) } }, 201);
});
