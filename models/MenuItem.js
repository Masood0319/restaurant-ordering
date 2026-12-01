import mongoose from "mongoose";

const menuItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 600 },
    price: { type: Number, required: true, min: 0, max: 100000 },
    image: { type: String, trim: true, default: "" },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    ingredients: [{ type: String, trim: true, maxlength: 80 }],
    preparationTime: { type: Number, min: 1, max: 240, default: 20 },
    isVegetarian: { type: Boolean, default: false, index: true },
    isAvailable: { type: Boolean, default: true, index: true },
    popularity: { type: Number, default: 0, min: 0 },
    calories: { type: Number, min: 0, max: 5000 },
  },
  { timestamps: true }
);

menuItemSchema.index({ name: "text", description: "text" });
menuItemSchema.index({ price: 1 });
menuItemSchema.index({ createdAt: -1 });

const MenuItem = mongoose.models.MenuItem || mongoose.model("MenuItem", menuItemSchema);

export default MenuItem;
