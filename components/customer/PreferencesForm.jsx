"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Field";
import { apiFetch, errorMessage } from "@/lib/client";

export function PreferencesForm({ user }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [preferences, setPreferences] = useState({
    orderUpdates: user.preferences?.orderUpdates !== false,
    reservationUpdates: user.preferences?.reservationUpdates !== false,
    promotions: Boolean(user.preferences?.promotions),
  });

  async function save() {
    if (!user.phone || user.phone.trim().length < 7) {
      toast.error("Add a contact number on your profile before saving preferences.");
      return;
    }
    setSaving(true);
    try {
      await apiFetch("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({
          fullName: user.fullName,
          phone: user.phone,
          profileImage: user.profileImage || "",
          address: user.address || {},
          preferences,
        }),
      });
      toast.success("Preferences saved.");
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <Checkbox
          label="Order updates"
          description="Status changes for your orders, in-app and by email when configured."
          checked={preferences.orderUpdates}
          onChange={(event) =>
            setPreferences((current) => ({ ...current, orderUpdates: event.target.checked }))
          }
        />
        <Checkbox
          label="Reservation updates"
          description="Confirmations, changes and reminders for your table bookings."
          checked={preferences.reservationUpdates}
          onChange={(event) =>
            setPreferences((current) => ({ ...current, reservationUpdates: event.target.checked }))
          }
        />
        <Checkbox
          label="Seasonal menus and offers"
          description="Occasional emails about new dishes and events. No more than once a month."
          checked={preferences.promotions}
          onChange={(event) =>
            setPreferences((current) => ({ ...current, promotions: event.target.checked }))
          }
        />
      </div>

      <div className="rounded-xl border border-charcoal-100 bg-cream-50/60 px-4 py-3 text-xs leading-relaxed text-charcoal-500">
        Transactional messages (order confirmations and reservation decisions) are always delivered
        in-app so you never miss an update. To change your password, open{" "}
        <Link href="/account/password" className="link-quiet">
          password &amp; security
        </Link>
        .
      </div>

      <div className="flex justify-end">
        <Button onClick={save} loading={saving}>
          Save preferences
        </Button>
      </div>
    </div>
  );
}
