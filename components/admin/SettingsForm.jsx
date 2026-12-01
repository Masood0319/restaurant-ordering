"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Select, Checkbox } from "@/components/ui/Field";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { apiFetch, errorMessage } from "@/lib/client";
import { WEEKDAY_NAMES } from "@/lib/utils";

export function SettingsForm({ settings, capabilities }) {
  const router = useRouter();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);

  function set(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function setHours(day, field, value) {
    setForm((current) => ({
      ...current,
      openingHours: current.openingHours.map((entry) =>
        entry.day === day ? { ...entry, [field]: value } : entry
      ),
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        restaurantName: form.restaurantName,
        tagline: form.tagline,
        description: form.description,
        phone: form.phone,
        email: form.email,
        addressLine: form.addressLine,
        city: form.city,
        mapUrl: form.mapUrl,
        social: form.social,
        openingHours: form.openingHours,
        taxRate: Number(form.taxRate),
        deliveryFee: Number(form.deliveryFee),
        freeDeliveryThreshold: Number(form.freeDeliveryThreshold),
        reservationDurationMinutes: Number(form.reservationDurationMinutes),
        reservationBufferMinutes: Number(form.reservationBufferMinutes),
        minAdvanceHours: Number(form.minAdvanceHours),
        maxAdvanceDays: Number(form.maxAdvanceDays),
        maxGuestsPerReservation: Number(form.maxGuestsPerReservation),
        cancellationWindowHours: Number(form.cancellationWindowHours),
      };
      const data = await apiFetch("/api/settings", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setForm((current) => ({
        ...current,
        ...data.settings,
        openingHours: data.publicSettings.openingHours,
      }));
      toast.success("Settings saved. The public site uses them on the next request.");
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card>
        <CardHeader title="Restaurant identity" description="Shown across the public website." />
        <CardBody className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Restaurant name"
              value={form.restaurantName}
              onChange={(event) => set("restaurantName", event.target.value)}
              required
            />
            <Input
              label="Tagline"
              value={form.tagline}
              onChange={(event) => set("tagline", event.target.value)}
            />
          </div>
          <Textarea
            label="Description"
            value={form.description}
            onChange={(event) => set("description", event.target.value)}
            rows={3}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Phone"
              value={form.phone}
              onChange={(event) => set("phone", event.target.value)}
              required
            />
            <Input
              label="Contact email"
              type="email"
              value={form.email}
              onChange={(event) => set("email", event.target.value)}
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Street address"
              value={form.addressLine}
              onChange={(event) => set("addressLine", event.target.value)}
              required
            />
            <Input
              label="City / postal code"
              value={form.city}
              onChange={(event) => set("city", event.target.value)}
              required
            />
          </div>
          <Input
            label="Map link"
            value={form.mapUrl}
            onChange={(event) => set("mapUrl", event.target.value)}
            placeholder="https://maps.google.com/?q=…"
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Instagram"
              value={form.social?.instagram || ""}
              onChange={(event) =>
                set("social", { ...(form.social || {}), instagram: event.target.value })
              }
            />
            <Input
              label="Facebook"
              value={form.social?.facebook || ""}
              onChange={(event) =>
                set("social", { ...(form.social || {}), facebook: event.target.value })
              }
            />
            <Input
              label="X / Twitter"
              value={form.social?.x || ""}
              onChange={(event) => set("social", { ...(form.social || {}), x: event.target.value })}
            />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Opening hours"
          description="Used for the public site and to validate reservation slots."
        />
        <CardBody className="space-y-2">
          {WEEKDAY_NAMES.map((name, day) => {
            const hours = form.openingHours.find((entry) => Number(entry.day) === day) || {
              day,
              open: "11:30",
              close: "22:00",
              closed: false,
            };
            return (
              <div
                key={name}
                className="grid items-center gap-2 rounded-xl border border-charcoal-100 px-3 py-2 sm:grid-cols-[110px_1fr_1fr_auto]"
              >
                <p className="text-sm font-medium text-charcoal-800">{name}</p>
                <input
                  type="time"
                  className="input h-9"
                  value={hours.open}
                  disabled={hours.closed}
                  onChange={(event) => setHours(day, "open", event.target.value)}
                  aria-label={`${name} opening time`}
                />
                <input
                  type="time"
                  className="input h-9"
                  value={hours.close}
                  disabled={hours.closed}
                  onChange={(event) => setHours(day, "close", event.target.value)}
                  aria-label={`${name} closing time`}
                />
                <Checkbox
                  label="Closed"
                  checked={hours.closed}
                  onChange={(event) => setHours(day, "closed", event.target.checked)}
                />
              </div>
            );
          })}
        </CardBody>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Pricing" description="Applied server-side to every new order." />
          <CardBody className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Tax rate (%)"
                type="number"
                step="0.1"
                min="0"
                max="30"
                value={form.taxRate}
                onChange={(event) => set("taxRate", event.target.value)}
              />
              <Input
                label="Delivery fee"
                type="number"
                step="0.01"
                min="0"
                value={form.deliveryFee}
                onChange={(event) => set("deliveryFee", event.target.value)}
              />
              <Input
                label="Free delivery over"
                type="number"
                step="0.01"
                min="0"
                value={form.freeDeliveryThreshold}
                onChange={(event) => set("freeDeliveryThreshold", event.target.value)}
              />
            </div>
            <div className="rounded-xl bg-cream-50 px-3.5 py-2.5 text-[11px] text-charcoal-500">
              Currency is <span className="font-semibold">{form.currency}</span>. Set the{" "}
              <code className="rounded bg-white px-1">CURRENCY</code> field in the database to change
              it, so existing prices keep their meaning.
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Reservation policy"
            description="Drives availability, booking windows and cancellation rules."
          />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Table duration (min)"
              type="number"
              min="30"
              max="300"
              value={form.reservationDurationMinutes}
              onChange={(event) => set("reservationDurationMinutes", event.target.value)}
            />
            <Input
              label="Reset buffer (min)"
              type="number"
              min="0"
              max="120"
              value={form.reservationBufferMinutes}
              onChange={(event) => set("reservationBufferMinutes", event.target.value)}
            />
            <Input
              label="Minimum notice (hours)"
              type="number"
              min="0"
              max="72"
              value={form.minAdvanceHours}
              onChange={(event) => set("minAdvanceHours", event.target.value)}
            />
            <Input
              label="Booking horizon (days)"
              type="number"
              min="1"
              max="365"
              value={form.maxAdvanceDays}
              onChange={(event) => set("maxAdvanceDays", event.target.value)}
            />
            <Input
              label="Max online party size"
              type="number"
              min="1"
              max="40"
              value={form.maxGuestsPerReservation}
              onChange={(event) => set("maxGuestsPerReservation", event.target.value)}
            />
            <Input
              label="Free cancellation (hours)"
              type="number"
              min="0"
              max="72"
              value={form.cancellationWindowHours}
              onChange={(event) => set("cancellationWindowHours", event.target.value)}
            />
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Integrations" description="Configured through environment variables." />
        <CardBody className="grid gap-3 sm:grid-cols-3">
          {[
            {
              label: "Card payments",
              enabled: capabilities.onlinePayments,
              hint: "Add STRIPE_SECRET_KEY to enable online checkout.",
            },
            {
              label: "Transactional email",
              enabled: capabilities.email,
              hint: "Add EMAIL_USER and EMAIL_PASSWORD for notifications by email.",
            },
            {
              label: "Image uploads",
              enabled: capabilities.uploads,
              hint: "Add Cloudinary credentials to upload dish photos.",
            },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-charcoal-100 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-charcoal-800">{item.label}</p>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                    item.enabled
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-charcoal-100 text-charcoal-500"
                  }`}
                >
                  {item.enabled ? "Connected" : "Off"}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-charcoal-400">{item.hint}</p>
            </div>
          ))}
        </CardBody>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-charcoal-100 bg-white p-4">
        <p className="text-xs text-charcoal-400">
          Need to change your own password?{" "}
          <Link href="/account/password" className="link-quiet">
            Password &amp; security
          </Link>
          .
        </p>
        <Button type="submit" loading={saving}>
          <Save className="h-4 w-4" /> Save settings
        </Button>
      </div>
    </form>
  );
}
