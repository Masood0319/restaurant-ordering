import { getPublicSettingsSafe } from "@/lib/settings";
import { CartView } from "@/components/cart/CartView";

export const dynamic = "force-dynamic";

export const metadata = { title: "Your cart" };

export default async function CartPage() {
  const settings = await getPublicSettingsSafe();

  return (
    <section className="container-page py-10 sm:py-14">
      <p className="eyebrow">Your order</p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl">Shopping cart</h1>
      <p className="mt-2 max-w-lg text-sm text-charcoal-500">
        Review your dishes before checkout. Prices are confirmed against our live menu when the
        order is placed.
      </p>

      <div className="mt-8">
        <CartView settings={settings} />
      </div>
    </section>
  );
}
