import mongoose from "mongoose";

/**
 * One document per 30-minute seat slot held by a reservation.
 * The unique compound index (table + date + time) is the atomic guard against
 * double booking, including when two requests arrive at the same moment.
 */
const reservationSlotSchema = new mongoose.Schema(
  {
    table: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RestaurantTable",
      required: true,
    },
    date: { type: Date, required: true },
    time: { type: String, required: true },
    reservation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Reservation",
      required: true,
    },
  },
  { timestamps: true }
);

reservationSlotSchema.index({ table: 1, date: 1, time: 1 }, { unique: true });
reservationSlotSchema.index({ reservation: 1 });
reservationSlotSchema.index({ date: 1 });

const ReservationSlot =
  mongoose.models.ReservationSlot || mongoose.model("ReservationSlot", reservationSlotSchema);

export default ReservationSlot;
