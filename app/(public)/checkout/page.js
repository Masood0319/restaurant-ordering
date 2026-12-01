import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getPublicSettingsSafe } from "@/lib/settings";
import { CheckoutForm } from "@/components/cart/CheckoutForm";
import { ButtonLink } from "@/components/ui/Button";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const [user, settings] = await Promise.all([getSession(), getPublicSettingsSafe()]);

  if (!user) redirect("/login?next=/checkout");

  return (
    <section className="bg-cream-50/50">
      <div className="container-page py-10 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Almost there</p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl">Checkout</h1>
            <p className="mt-2 text-sm text-charcoal-500">
              Signed in as {user.fullName} · {user.email}
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-charcoal-100 bg-white px-4 py-2.5 text-xs text-charcoal-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Prices verified server-side
          </div>
        </div>

        {user.role !== "customer" ? (
          <div className="mt-8 rounded-2xl border border-charcoal-100 bg-white p-8">
            <h2 className="font-display text-xl">Ordering uses a customer account</h2>
            <p className="mt-2 max-w-lg text-sm text-charcoal-500">
              You are signed in as {user.role}. Staff and administrator accounts manage the
              restaurant rather than placing delivery orders. Sign in with a customer account to
              order, or open your workspace.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <ButtonLink href="/menu" variant="outline">
                Browse the menu
              </ButtonLink>
              <ButtonLink href={user.role === "admin" ? "/admin/dashboard" : "/staff/dashboard"}>
                Open workspace
              </ButtonLink>
            </div>
          </div>
        ) : (
          <div className="mt-8">
            <CheckoutForm user={user} settings={settings} />
          </div>
        )}

        <p className="mt-8 text-xs text-charcoal-400">
          Need help with an order? Call {settings.phone} or{" "}
          <Link href="/contact" className="link-quiet">
            send us a message
          </Link>
          . Delivery fee is {formatCurrency(settings.deliveryFee, settings.currency)} and free over{" "}
          {formatCurrency(settings.freeDeliveryThreshold, settings.currency)}.
        </p>
      </div>
    </section>
  );
}
