import mongoose from "mongoose";

const dayHoursSchema = new mongoose.Schema(
  {
    day: { type: Number, required: true, min: 0, max: 6 },
    open: { type: String, default: "11:00" },
    close: { type: String, default: "22:30" },
    closed: { type: Boolean, default: false },
  },
  { _id: false }
);

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: "restaurant" },
    restaurantName: { type: String, default: "Saffron Table", trim: true, maxlength: 80 },
    tagline: { type: String, default: "Modern Indian kitchen & grill", trim: true, maxlength: 140 },
    description: { type: String, default: "", trim: true, maxlength: 1200 },
    phone: { type: String, default: "+1 (415) 555-0142", trim: true, maxlength: 30 },
    email: { type: String, default: "hello@saffrontable.com", trim: true, maxlength: 120 },
    addressLine: { type: String, default: "218 Larkin Street", trim: true, maxlength: 160 },
    city: { type: String, default: "San Francisco, CA 94102", trim: true, maxlength: 120 },
    mapUrl: { type: String, default: "", trim: true, maxlength: 500 },
    social: {
      instagram: { type: String, default: "", trim: true, maxlength: 200 },
      facebook: { type: String, default: "", trim: true, maxlength: 200 },
      x: { type: String, default: "", trim: true, maxlength: 200 },
    },
    openingHours: { type: [dayHoursSchema], default: [] },
    taxRate: { type: Number, default: 8.5, min: 0, max: 30 },
    deliveryFee: { type: Number, default: 4.5, min: 0, max: 100 },
    freeDeliveryThreshold: { type: Number, default: 40, min: 0, max: 1000 },
    currency: { type: String, default: "USD", uppercase: true, maxlength: 3 },
    reservationDurationMinutes: { type: Number, default: 90, min: 30, max: 300 },
    reservationBufferMinutes: { type: Number, default: 30, min: 0, max: 120 },
    minAdvanceHours: { type: Number, default: 2, min: 0, max: 72 },
    maxAdvanceDays: { type: Number, default: 60, min: 1, max: 365 },
    maxGuestsPerReservation: { type: Number, default: 12, min: 1, max: 40 },
    cancellationWindowHours: { type: Number, default: 3, min: 0, max: 72 },
  },
  { timestamps: true }
);

const Setting = mongoose.models.Setting || mongoose.model("Setting", settingsSchema);

export default Setting;
