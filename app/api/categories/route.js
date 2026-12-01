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
import { categorySchema } from "@/lib/validations/menu";
import { listCategories } from "@/lib/queries";
import { slugify } from "@/lib/utils";
import Category from "@/models/Category";

export const dynamic = "force-dynamic";

export const GET = route(async (request) => {
  const { searchParams } = new URL(request.url);
  const wantsInactive = searchParams.get("includeInactive") === "true";
  if (wantsInactive) {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      throw new ApiError(403, "Only administrators can view inactive categories.");
    }
  }
  const categories = await listCategories({ includeInactive: wantsInactive });
  return ok({ categories });
});

export const POST = route(async (request) => {
  assertSameOrigin(request);
  await requireUser(["admin"]);

  const body = await parseJson(request);
  const data = await parseWith(categorySchema, body);

  await connectDB();
  const slug = slugify(data.name);
  const exists = await Category.findOne({
    $or: [{ name: new RegExp(`^${data.name}$`, "i") }, { slug }],
  })
    .select("_id")
    .lean();
  if (exists) throw new ApiError(409, "A category with that name already exists.");

  const category = await Category.create({ ...data, slug });
  return ok({ category: { ...category.toObject(), _id: String(category._id) } }, 201);
});
