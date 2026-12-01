import mongoose from "mongoose";

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "out_for_delivery",
  "completed",
  "cancelled",
];

export const PAYMENT_METHODS = ["cash", "pay_at_restaurant", "online"];
export const PAYMENT_STATUSES = ["unpaid", "paid", "failed", "refunded"];
export const ORDER_TYPES = ["delivery", "pickup", "dine-in"];

const orderItemSchema = new mongoose.Schema(
  {
    menuItem: { type: mongoose.Schema.Types.ObjectId, ref: "MenuItem", required: true },
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1, max: 50 },
    image: { type: String, default: "" },
  },
  { _id: false }
);

const statusEntrySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    at: { type: Date, default: Date.now },
    by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    note: { type: String, trim: true, maxlength: 240, default: "" },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0,
        message: "An order must contain at least one item.",
      },
    },
    subtotal: { type: Number, required: true, min: 0 },
    tax: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, required: true, min: 0, default: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    orderType: { type: String, enum: ORDER_TYPES, required: true, default: "pickup" },
    deliveryAddress: {
      line1: { type: String, trim: true, maxlength: 160, default: "" },
      city: { type: String, trim: true, maxlength: 80, default: "" },
      postalCode: { type: String, trim: true, maxlength: 20, default: "" },
    },
    contactPhone: { type: String, required: true, trim: true, maxlength: 30 },
    specialInstructions: { type: String, trim: true, maxlength: 500, default: "" },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, required: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: "unpaid", index: true },
    orderStatus: { type: String, enum: ORDER_STATUSES, default: "pending", index: true },
    statusHistory: { type: [statusEntrySchema], default: [] },
    estimatedReadyAt: { type: Date },
    cancelledReason: { type: String, trim: true, maxlength: 240, default: "" },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1, createdAt: -1 });

const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);

export default Order;
