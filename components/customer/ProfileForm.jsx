"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { apiFetch, errorMessage } from "@/lib/client";

export function ProfileForm({ user }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: user.fullName || "",
    phone: user.phone || "",
    profileImage: user.profileImage || "",
    line1: user.address?.line1 || "",
    city: user.address?.city || "",
    postalCode: user.address?.postalCode || "",
    instructions: user.address?.instructions || "",
  });
  const [errors, setErrors] = useState({});

  function set(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      await apiFetch("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({
          fullName: form.fullName,
          phone: form.phone,
          profileImage: form.profileImage,
          address: {
            line1: form.line1,
            city: form.city,
            postalCode: form.postalCode,
            instructions: form.instructions,
          },
        }),
      });
      toast.success("Profile updated.");
      router.refresh();
    } catch (error) {
      setErrors(error.fields || {});
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Full name"
          value={form.fullName}
          onChange={(event) => set("fullName", event.target.value)}
          error={errors.fullName}
          required
        />
        <Input
          label="Contact number"
          type="tel"
          value={form.phone}
          onChange={(event) => set("phone", event.target.value)}
          error={errors.phone}
          placeholder="+92 (937) 555-0134"
          required
        />
      </div>

      <Input
        label="Email address"
        value={user.email}
        readOnly
        disabled
        hint="Contact the restaurant if you need to change the email on your account."
      />

      <Input
        label="Profile image URL"
        value={form.profileImage}
        onChange={(event) => set("profileImage", event.target.value)}
        error={errors.profileImage}
        placeholder="https://… or /images/avatar.jpg"
        hint="Optional. Used beside your reviews and in the top bar."
      />

      <div>
        <p className="text-sm font-semibold text-charcoal-800">Delivery address</p>
        <p className="mt-0.5 text-xs text-charcoal-400">
          Pre-filled at checkout. You can still edit it per order.
        </p>
        <div className="mt-3 grid gap-4">
          <Input
            label="Street address"
            value={form.line1}
            onChange={(event) => set("line1", event.target.value)}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="City"
              value={form.city}
              onChange={(event) => set("city", event.target.value)}
            />
            <Input
              label="Postal code"
              value={form.postalCode}
              onChange={(event) => set("postalCode", event.target.value)}
            />
          </div>
          <Input
            label="Delivery notes"
            value={form.instructions}
            onChange={(event) => set("instructions", event.target.value)}
            placeholder="Gate code, floor, leave at the door…"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          Save profile
        </Button>
      </div>
    </form>
  );
}
