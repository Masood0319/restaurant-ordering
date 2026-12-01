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
import { tableSchema } from "@/lib/validations/tables";
import RestaurantTable from "@/models/RestaurantTable";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  await connectDB();
  const session = await getSession();
  const canSeeAll = session?.role === "admin" || session?.role === "staff";

  const tables = await RestaurantTable.find(canSeeAll ? {} : { isActive: true })
    .sort({ tableNumber: 1 })
    .lean();

  return ok({
    tables: tables.map((table) => ({
      id: String(table._id),
      tableNumber: table.tableNumber,
      capacity: table.capacity,
      section: table.section,
      status: table.status,
      isActive: table.isActive,
      description: table.description || "",
    })),
  });
});

export const POST = route(async (request) => {
  assertSameOrigin(request);
  await requireUser(["admin"]);

  const body = await parseJson(request);
  const data = await parseWith(tableSchema, body);

  await connectDB();
  const existing = await RestaurantTable.findOne({
    tableNumber: new RegExp(`^${data.tableNumber}$`, "i"),
  })
    .select("_id")
    .lean();
  if (existing) throw new ApiError(409, "A table with that number already exists.");

  const table = await RestaurantTable.create(data);
  return ok(
    {
      table: {
        id: String(table._id),
        tableNumber: table.tableNumber,
        capacity: table.capacity,
        section: table.section,
        status: table.status,
        isActive: table.isActive,
        description: table.description || "",
      },
    },
    201
  );
});
