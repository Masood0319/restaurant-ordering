import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { SetupState } from "@/components/common/SetupState";

export const dynamic = "force-dynamic";

export const metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  let settings;
  try {
    settings = await getSettings();
  } catch (error) {
    console.error("[admin settings]", error.message);
    return <SetupState title="Settings need a database connection" />;
  }

  const plain = {
    restaurantName: settings.restaurantName,
    tagline: settings.tagline,
    description: settings.description,
    phone: settings.phone,
    email: settings.email,
    addressLine: settings.addressLine,
    city: settings.city,
    mapUrl: settings.mapUrl || "",
    social: {
      instagram: settings.social?.instagram || "",
      facebook: settings.social?.facebook || "",
      x: settings.social?.x || "",
    },
    openingHours: settings.openingHours.map((entry) => ({ ...entry })),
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
  };

  const capabilities = {
    onlinePayments: Boolean(process.env.STRIPE_SECRET_KEY),
    email: Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASSWORD),
    uploads: Boolean(
      process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET
    ),
  };

  return (
    <div className="max-w-5xl">
      <PageHeader
        eyebrow="Restaurant"
        title="Settings"
        description="Every value here is read by the public site and the API at request time — no redeploy needed."
      />
      <SettingsForm settings={plain} capabilities={capabilities} />
    </div>
  );
}
