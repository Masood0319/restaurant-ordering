import Link from "next/link";
import { SearchX, UtensilsCrossed } from "lucide-react";
import { listMenuItems } from "@/lib/queries";
import { getPublicSettingsSafe } from "@/lib/settings";
import { MenuCard } from "@/components/menu/MenuCard";
import { MenuFilters } from "@/components/menu/MenuFilters";
import { Pagination } from "@/components/common/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { ButtonLink } from "@/components/ui/Button";
import { SetupState } from "@/components/common/SetupState";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Menu",
  description:
    "Explore the Saffron Table menu: wood-fired grills, biryanis, fresh pasta, desserts and drinks.",
};

const FILTER_KEYS = ["q", "category", "minPrice", "maxPrice", "vegetarian", "available", "sort"];

export default async function MenuPage({ searchParams }) {
  const params = await searchParams;
  const page = Number(params.page) || 1;

  let result;
  let settings;

  try {
    [result, settings] = await Promise.all([
      listMenuItems({
        q: params.q,
        category: params.category,
        minPrice: params.minPrice,
        maxPrice: params.maxPrice,
        vegetarian: params.vegetarian === "true" ? "true" : params.vegetarian === "false" ? "false" : undefined,
        available: params.available === "false" ? "false" : "true",
        sort: params.sort,
        page,
        limit: 12,
      }),
      getPublicSettingsSafe(),
    ]);
  } catch (error) {
    console.error("[menu] unable to load menu:", error.message);
    return <SetupState title="The menu needs a database connection" />;
  }

  const initial = Object.fromEntries(FILTER_KEYS.map((key) => [key, params[key] || ""]));
  const activeCategory = result.categories.find(
    (category) => category.slug === (params.category || "")
  );

  return (
    <>
      <section className="border-b border-charcoal-100 bg-cream-100/70">
        <div className="container-page py-12 sm:py-16">
          <p className="eyebrow">The menu</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-4xl sm:text-5xl">
                {activeCategory ? activeCategory.name : "Cooked over fire, served with care"}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-charcoal-500">
                {activeCategory?.description ||
                  "Every dish is prepared to order. Filter by category, price or dietary preference, then add to your basket."}
              </p>
            </div>
            <div className="rounded-2xl border border-charcoal-100 bg-white px-4 py-3 text-xs text-charcoal-500 shadow-soft">
              <p className="font-semibold text-charcoal-800">Prefer to dine in?</p>
              <Link href="/reservations" className="link-quiet mt-1 inline-block">
                Reserve a table →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page grid gap-8 py-10 lg:grid-cols-[280px_1fr] lg:py-14">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5">
            <MenuFilters categories={result.categories} initial={initial} resultCount={result.total} />
          </div>
        </aside>

        <div>
          {result.items.length ? (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {result.items.map((item, index) => (
                  <MenuCard
                    key={item._id}
                    item={item}
                    currency={settings.currency}
                    priority={index < 3}
                  />
                ))}
              </div>
              <div className="mt-8 overflow-hidden rounded-2xl border border-charcoal-100 bg-white">
                <Pagination
                  page={result.page}
                  pages={result.pages}
                  basePath="/menu"
                  searchParams={params}
                />
              </div>
            </>
          ) : (
            <EmptyState
              icon={params.q ? SearchX : UtensilsCrossed}
              title={params.q ? `No dishes match “${params.q}”` : "No dishes match these filters"}
              description="Try a different search term, widen the price range, or explore another category."
              action={
                <ButtonLink href="/menu" variant="outline">
                  Reset filters
                </ButtonLink>
              }
            />
          )}
        </div>
      </section>
    </>
  );
}
