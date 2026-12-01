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
import { tableUpdateSchema } from "@/lib/validations/tables";
import { broadcast } from "@/lib/realtime";
import RestaurantTable from "@/models/RestaurantTable";
import Reservation from "@/models/Reservation";

export const dynamic = "force-dynamic";

function serverError(message) {
  return new ApiError(400, message);
}

async function findTable(id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, "Table not found.");
  await connectDB();
  const table = await RestaurantTable.findById(id);
  if (!table) throw new ApiError(404, "Table not found.");
  return table;
}

export const PATCH = route(async (request, context) => {
  assertSameOrigin(request);
  const user = await requireUser(["admin", "staff"]);
  const { id } = await context.params;
  const table = await findTable(id);

  const body = await parseJson(request);
  const data = await parseWith(tableUpdateSchema, body);

  if (user.role === "staff") {
    const allowed = Object.keys(data).filter((key) => data[key] !== undefined);
    if (allowed.some((key) => key !== "status")) {
      throw new ApiError(403, "Staff can only update the live table status.");
    }
    if (!data.status) throw new ApiError(422, "Choose a table status.");
  }

  Object.assign(table, data);
  await table.save();

  broadcast("ops", "table:status", { id: String(table._id), status: table.status });

  return ok({
    table: {
      id: String(table._id),
      tableNumber: table.tableNumber,
      capacity: table.capacity,
      section: table.section,
      status: table.status,
      isActive: table.isActive,
      description: table.description || "",
    },
  });
});

export const PUT = route(async (request, context) => {
  assertSameOrigin(request);
  await requireUser(["admin"]);
  const { id } = await context.params;
  const table = await findTable(id);

  const body = await parseJson(request);
  const data = await parseWith(tableUpdateSchema, body);

  if (
    data.capacity !== undefined &&
    Number(data.capacity) < 1
  ) {
    throw serverError("Capacity must be at least 1.");
  }

  Object.assign(table, data);
  await table.save();

  return ok({
    table: {
      id: String(table._id),
      tableNumber: table.tableNumber,
      capacity: table.capacity,
      section: table.section,
      status: table.status,
      isActive: table.isActive,
      description: table.description || "",
    },
  });
});

export const DELETE = route(async (request, context) => {
  assertSameOrigin(request);
  await requireUser(["admin"]);
  const { id } = await context.params;
  const table = await findTable(id);

  const upcoming = await Reservation.countDocuments({
    table: table._id,
    reservationStatus: { $in: ["pending", "confirmed"] },
  });
  if (upcoming > 0) {
    throw new ApiError(
      409,
      `This table has ${upcoming} active reservation${upcoming === 1 ? "" : "s"}. Reassign or cancel them first.`
    );
  }

  const history = await Reservation.countDocuments({ table: table._id });
  if (history > 0) {
    table.isActive = false;
    await table.save();
    return ok({ deactivated: true, message: "Table deactivated to preserve reservation history." });
  }

  await RestaurantTable.findByIdAndDelete(table._id);
  return ok({ deleted: true });
});
