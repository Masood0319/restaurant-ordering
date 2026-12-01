import { getSession } from "@/lib/auth";
import { getPublicSettingsSafe } from "@/lib/settings";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }) {
  const [user, settings] = await Promise.all([getSession(), getPublicSettingsSafe()]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SiteHeader user={user} />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} />
    </div>
  );
}
