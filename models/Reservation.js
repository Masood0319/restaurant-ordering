import mongoose from "mongoose";

export const RESERVATION_STATUSES = [
  "pending",
  "confirmed",
  "rejected",
  "cancelled",
  "completed",
  "no-show",
];

const reservationSchema = new mongoose.Schema(
  {
    reservationNumber: { type: String, required: true, unique: true, index: true },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    table: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RestaurantTable",
      required: true,
      index: true,
    },
    // Always stored as UTC midnight for the chosen calendar date.
    reservationDate: { type: Date, required: true, index: true },
    startTime: { type: String, required: true, match: /^([01]\d|2[0-3]):([0-5]\d)$/ },
    endTime: { type: String, required: true, match: /^([01]\d|2[0-3]):([0-5]\d)$/ },
    guestCount: { type: Number, required: true, min: 1, max: 40 },
    contactPhone: { type: String, required: true, trim: true, maxlength: 30 },
    specialRequests: { type: String, trim: true, maxlength: 500, default: "" },
    reservationStatus: {
      type: String,
      enum: RESERVATION_STATUSES,
      default: "pending",
      index: true,
    },
    statusHistory: {
      type: [
        new mongoose.Schema(
          {
            status: { type: String, required: true },
            at: { type: Date, default: Date.now },
            by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
            note: { type: String, trim: true, maxlength: 240, default: "" },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
  },
  { timestamps: true }
);

reservationSchema.index({ reservationDate: 1, table: 1, reservationStatus: 1 });
reservationSchema.index({ customer: 1, reservationDate: -1 });

const Reservation =
  mongoose.models.Reservation || mongoose.model("Reservation", reservationSchema);

export default Reservation;
