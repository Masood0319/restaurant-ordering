import { connectDB } from "./mongodb.js";
import Setting from "../models/Setting.js";

export const DEFAULT_OPENING_HOURS = [
  { day: 0, open: "12:00", close: "21:30", closed: false },
  { day: 1, open: "11:30", close: "22:00", closed: false },
  { day: 2, open: "11:30", close: "22:00", closed: false },
  { day: 3, open: "11:30", close: "22:00", closed: false },
  { day: 4, open: "11:30", close: "22:30", closed: false },
  { day: 5, open: "11:30", close: "23:30", closed: false },
  { day: 6, open: "11:00", close: "23:30", closed: false },
];

export const DEFAULT_SETTINGS = {
  key: "restaurant",
  restaurantName: "Saffron Table",
  tagline: "Modern Indian kitchen & grill",
  description:
    "A neighbourhood dining room where slow-cooked Indian classics meet a wood-fired grill. Seasonal produce, house spice blends and a warm room built for long dinners.",
  phone: "+1 (415) 555-0142",
  email: "hello@saffrontable.com",
  addressLine: "218 Larkin Street",
  city: "San Francisco, CA 94102",
  mapUrl: "https://maps.google.com/?q=218+Larkin+Street+San+Francisco",
  social: { instagram: "", facebook: "", x: "" },
  openingHours: DEFAULT_OPENING_HOURS,
  taxRate: 8.5,
  deliveryFee: 4.5,
  freeDeliveryThreshold: 40,
  currency: "USD",
  reservationDurationMinutes: 90,
  reservationBufferMinutes: 30,
  minAdvanceHours: 2,
  maxAdvanceDays: 60,
  maxGuestsPerReservation: 12,
  cancellationWindowHours: 3,
};

export function normalizeOpeningHours(hours) {
  const list = Array.isArray(hours) ? hours : [];
  return DEFAULT_OPENING_HOURS.map((fallback) => {
    const match = list.find((entry) => Number(entry.day) === fallback.day);
    if (!match) return { ...fallback };
    return {
      day: fallback.day,
      open: /^\d{2}:\d{2}$/.test(match.open) ? match.open : fallback.open,
      close: /^\d{2}:\d{2}$/.test(match.close) ? match.close : fallback.close,
      closed: Boolean(match.closed),
    };
  });
}

export async function getSettings() {
  await connectDB();
  let settings = await Setting.findOne({ key: "restaurant" }).lean();

  if (!settings) {
    try {
      const created = await Setting.create(DEFAULT_SETTINGS);
      settings = created.toObject();
    } catch (error) {
      if (error?.code === 11000) {
        settings = await Setting.findOne({ key: "restaurant" }).lean();
      } else {
        throw error;
      }
    }
  }

  return {
    ...DEFAULT_SETTINGS,
    ...settings,
    social: { ...DEFAULT_SETTINGS.social, ...(settings?.social || {}) },
    openingHours: normalizeOpeningHours(settings?.openingHours),
  };
}

export async function getPublicSettingsSafe() {
  try {
    return toPublicSettings(await getSettings());
  } catch (error) {
    console.error("[settings] falling back to defaults:", error.message);
    return toPublicSettings(DEFAULT_SETTINGS);
  }
}

/** Settings that are safe to send to the browser. */
export function toPublicSettings(settings) {
  return {
    restaurantName: settings.restaurantName,
    tagline: settings.tagline,
    description: settings.description,
    phone: settings.phone,
    email: settings.email,
    addressLine: settings.addressLine,
    city: settings.city,
    mapUrl: settings.mapUrl,
    social: settings.social,
    openingHours: settings.openingHours,
    taxRate: settings.taxRate,
    deliveryFee: settings.deliveryFee,
    freeDeliveryThreshold: settings.freeDeliveryThreshold,
    currency: settings.currency,
    reservationDurationMinutes: settings.reservationDurationMinutes,
    reservationBufferMinutes: settings.reservationBufferMinutes,
    minAdvanceHours: settings.minAdvanceHours,
    maxAdvanceDays: settings.maxAdvanceDays,
    maxGuestsPerReservation: settings.maxGuestsPerReservation,
    cancellationWindowHours: settings.cancellationWindowHours,
    onlinePaymentsEnabled: Boolean(process.env.STRIPE_SECRET_KEY),
    emailEnabled: Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASSWORD),
    timezone: process.env.RESTAURANT_TIMEZONE || "America/Los_Angeles",
  };
}
