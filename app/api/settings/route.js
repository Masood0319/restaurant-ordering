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
import { settingsSchema } from "@/lib/validations/tables";
import { getSettings, normalizeOpeningHours, toPublicSettings } from "@/lib/settings";
import { broadcast } from "@/lib/realtime";
import { timeToMinutes } from "@/lib/utils";
import Setting from "@/models/Setting";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const session = await getSession();
  const settings = await getSettings();

  if (session?.role === "admin") {
    return ok({
      settings: { ...settings, _id: settings._id ? String(settings._id) : undefined },
      publicSettings: toPublicSettings(settings),
      onlinePaymentsEnabled: Boolean(process.env.STRIPE_SECRET_KEY),
      emailEnabled: Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASSWORD),
      imageUploadsEnabled: Boolean(
        process.env.CLOUDINARY_CLOUD_NAME &&
          process.env.CLOUDINARY_API_KEY &&
          process.env.CLOUDINARY_API_SECRET
      ),
    });
  }

  return ok({ settings: toPublicSettings(settings) });
});

export const PUT = route(async (request) => {
  assertSameOrigin(request);
  await requireUser(["admin"]);

  const body = await parseJson(request);
  const data = await parseWith(settingsSchema, body);

  for (const day of data.openingHours) {
    if (day.closed) continue;
    if (timeToMinutes(day.close) <= timeToMinutes(day.open)) {
      throw new ApiError(
        422,
        "Closing time must be after opening time (overnight service is not supported).",
        { fields: { openingHours: [`Closing time must be after opening time for day ${day.day}`] } }
      );
    }
  }

  await connectDB();
  const doc = await Setting.findOneAndUpdate(
    { key: "restaurant" },
    { ...data, openingHours: normalizeOpeningHours(data.openingHours), key: "restaurant" },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).lean();

  broadcast("global", "settings:updated", {});

  return ok({
    settings: { ...doc, _id: String(doc._id) },
    publicSettings: toPublicSettings({ ...doc, social: doc.social, openingHours: normalizeOpeningHours(doc.openingHours) }),
  });
});
