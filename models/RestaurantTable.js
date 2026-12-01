import mongoose from "mongoose";

export const TABLE_STATUSES = ["available", "reserved", "occupied", "cleaning"];

const tableSchema = new mongoose.Schema(
  {
    tableNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 20,
    },
    capacity: { type: Number, required: true, min: 1, max: 40 },
    section: { type: String, required: true, trim: true, maxlength: 60, default: "Main Dining" },
    status: { type: String, enum: TABLE_STATUSES, default: "available", index: true },
    isActive: { type: Boolean, default: true, index: true },
    description: { type: String, trim: true, maxlength: 240, default: "" },
  },
  { timestamps: true }
);

tableSchema.index({ capacity: 1 });

const RestaurantTable =
  mongoose.models.RestaurantTable || mongoose.model("RestaurantTable", tableSchema);

export default RestaurantTable;
