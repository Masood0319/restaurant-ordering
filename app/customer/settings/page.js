import Link from "next/link";
import { Bell, KeyRound, ShieldCheck } from "lucide-react";
import { getSession } from "@/lib/auth";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { PreferencesForm } from "@/components/customer/PreferencesForm";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Settings" };

export default async function CustomerSettingsPage() {
  const user = await getSession();

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Preferences"
        title="Settings"
        description="Choose what you hear about and review the security of your account."
      />

      <Card>
        <CardHeader
          title="Notifications"
          description="What we email you about, alongside in-app updates."
          action={<Bell className="h-4 w-4 text-charcoal-300" />}
        />
        <CardBody>
          <PreferencesForm user={user} />
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Security" action={<ShieldCheck className="h-4 w-4 text-charcoal-300" />} />
        <CardBody className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-charcoal-800">Password</p>
              <p className="text-xs text-charcoal-400">
                Use at least 8 characters with a letter and a number.
              </p>
            </div>
            <Link
              href="/account/password"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-charcoal-200 px-3.5 text-xs font-semibold text-charcoal-700 hover:bg-charcoal-50"
            >
              <KeyRound className="h-3.5 w-3.5" /> Change password
            </Link>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-charcoal-100 pt-4">
            <div>
              <p className="text-sm font-semibold text-charcoal-800">Account role</p>
              <p className="text-xs text-charcoal-400">
                Joined {formatDate(user.createdAt)}
                {user.lastLoginAt ? ` · Last sign-in ${formatDate(user.lastLoginAt)}` : ""}
              </p>
            </div>
            <Badge tone="burgundy">{user.role}</Badge>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
