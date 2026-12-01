import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import mongoose from "mongoose";
import {
  ArrowLeft,
  ChevronRight,
  Clock,
  Flame,
  Leaf,
  Lock,
  MessageSquare,
  Utensils,
} from "lucide-react";
import { getMenuItemDetail } from "@/lib/queries";
import { getSession } from "@/lib/auth";
import { getPublicSettingsSafe } from "@/lib/settings";
import { DishPurchasePanel } from "@/components/menu/DishPurchasePanel";
import { ReviewForm } from "@/components/forms/ReviewForm";
import { MenuCard } from "@/components/menu/MenuCard";
import { Stars } from "@/components/common/Stars";
import { Badge } from "@/components/ui/Badge";
import { SetupState } from "@/components/common/SetupState";
import { formatDate, formatCurrency } from "@/lib/utils";
import Order from "@/models/Order";
import Review from "@/models/Review";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return { title: "Dish not found" };

  try {
    const detail = await getMenuItemDetail(id);
    if (!detail) return { title: "Dish not found" };
    return {
      title: detail.item.name,
      description: detail.item.description,
    };
  } catch {
    return { title: "Menu" };
  }
}

export default async function DishPage({ params }) {
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) notFound();

  let detail;
  let settings;
  let session;

  try {
    [detail, settings, session] = await Promise.all([
      getMenuItemDetail(id),
      getPublicSettingsSafe(),
      getSession(),
    ]);
  } catch (error) {
    console.error("[dish] unable to load dish:", error.message);
    return <SetupState title="This dish needs a database connection" />;
  }

  if (!detail) notFound();

  const { item, reviews, ratingAverage, reviewCount, related, timesOrdered } = detail;

  let canReview = false;
  let hasReviewed = false;
  if (session) {
    try {
      const [completedOrder, existingReview] = await Promise.all([
        Order.exists({
          customer: session.id,
          orderStatus: "completed",
          "items.menuItem": item._id,
        }),
        Review.exists({ customer: session.id, menuItem: item._id }),
      ]);
      canReview = Boolean(completedOrder) && !existingReview;
      hasReviewed = Boolean(existingReview);
    } catch {
      canReview = false;
    }
  }

  return (
    <>
      <div className="border-b border-charcoal-100 bg-cream-50/60">
        <nav className="container-page flex items-center gap-1.5 py-4 text-xs text-charcoal-400">
          <Link href="/" className="hover:text-burgundy-700">
            Home
          </Link>
          <ChevronRight className="h-3 w-3" />
          <Link href="/menu" className="hover:text-burgundy-700">
            Menu
          </Link>
          {item.category ? (
            <>
              <ChevronRight className="h-3 w-3" />
              <Link href={`/menu?category=${item.category.slug}`} className="hover:text-burgundy-700">
                {item.category.name}
              </Link>
            </>
          ) : null}
          <ChevronRight className="h-3 w-3" />
          <span className="max-w-[160px] truncate text-charcoal-600">{item.name}</span>
        </nav>
      </div>

      <section className="container-page grid gap-10 py-10 lg:grid-cols-2 lg:py-14">
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-cream-100">
          {item.image ? (
            <Image
              src={item.image}
              alt={item.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-charcoal-300">
              <Utensils className="h-12 w-12" />
            </div>
          )}
          <div className="absolute left-4 top-4 flex flex-wrap gap-2">
            {item.isVegetarian ? (
              <Badge tone="green" className="bg-white/95 backdrop-blur">
                <Leaf className="h-3 w-3" /> Vegetarian
              </Badge>
            ) : (
              <Badge tone="burgundy" className="bg-white/95 backdrop-blur">
                <Flame className="h-3 w-3" /> Chef’s grill
              </Badge>
            )}
            {item.isAvailable === false ? (
              <Badge tone="red" className="bg-white/95 backdrop-blur">
                Sold out
              </Badge>
            ) : null}
          </div>
        </div>

        <div>
          <Link
            href="/menu"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-charcoal-400 hover:text-burgundy-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to menu
          </Link>

          {item.category ? <p className="eyebrow mt-5">{item.category.name}</p> : null}
          <h1 className="mt-2 font-display text-3xl sm:text-4xl">{item.name}</h1>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-charcoal-400">
            {reviewCount ? (
              <span className="inline-flex items-center gap-1.5">
                <Stars rating={ratingAverage} size="h-3.5 w-3.5" />
                <span>
                  {ratingAverage} · {reviewCount} review{reviewCount === 1 ? "" : "s"}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5" /> No reviews yet
              </span>
            )}
            {timesOrdered > 0 ? <span>Ordered {timesOrdered} times</span> : null}
          </div>

          <p className="mt-5 font-display text-3xl text-burgundy-700">
            {formatCurrency(item.price, settings.currency)}
          </p>
          <p className="mt-4 text-sm leading-relaxed text-charcoal-600">{item.description}</p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-charcoal-100 bg-white px-4 py-3">
              <Clock className="h-4 w-4 text-gold-600" />
              <p className="mt-2 text-xs text-charcoal-400">Prep time</p>
              <p className="text-sm font-semibold text-charcoal-800">
                {item.preparationTime || 20} min
              </p>
            </div>
            <div className="rounded-xl border border-charcoal-100 bg-white px-4 py-3">
              <Leaf className="h-4 w-4 text-gold-600" />
              <p className="mt-2 text-xs text-charcoal-400">Dietary</p>
              <p className="text-sm font-semibold text-charcoal-800">
                {item.isVegetarian ? "Vegetarian" : "Contains meat"}
              </p>
            </div>
            {item.calories ? (
              <div className="rounded-xl border border-charcoal-100 bg-white px-4 py-3">
                <Flame className="h-4 w-4 text-gold-600" />
                <p className="mt-2 text-xs text-charcoal-400">Energy</p>
                <p className="text-sm font-semibold text-charcoal-800">{item.calories} kcal</p>
              </div>
            ) : null}
          </div>

          {item.ingredients?.length ? (
            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-400">
                Ingredients
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {item.ingredients.map((ingredient) => (
                  <span
                    key={ingredient}
                    className="rounded-full border border-charcoal-200 bg-white px-2.5 py-1 text-xs text-charcoal-600"
                  >
                    {ingredient}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-7">
            <DishPurchasePanel item={item} currency={settings.currency} />
          </div>
        </div>
      </section>

      <section className="container-page grid gap-10 border-t border-charcoal-100 py-12 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="font-display text-2xl">
            Guest reviews {reviewCount ? <span className="text-charcoal-300">({reviewCount})</span> : null}
          </h2>

          {reviews.length ? (
            <ul className="mt-5 space-y-4">
              {reviews.map((review) => (
                <li key={review.id} className="card p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-charcoal-900">
                        {review.customerName}
                      </p>
                      <p className="text-xs text-charcoal-400">Verified diner</p>
                    </div>
                    <Stars rating={review.rating} size="h-3.5 w-3.5" />
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-charcoal-600">{review.comment}</p>
                  <p className="mt-3 text-[11px] text-charcoal-400">
                    {formatDate(review.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-xl border border-dashed border-charcoal-200 bg-cream-50/60 px-5 py-8 text-center text-sm text-charcoal-500">
              No reviews for this dish yet. Reviews open after a completed order.
            </p>
          )}
        </div>

        <div>
          {!session ? (
            <div className="rounded-2xl border border-charcoal-100 bg-white p-5">
              <Lock className="h-5 w-5 text-burgundy-600" />
              <h3 className="mt-3 text-base font-semibold text-charcoal-900">
                Ordered this dish before?
              </h3>
              <p className="mt-1.5 text-sm text-charcoal-500">
                Sign in to leave a review for dishes from your completed orders.
              </p>
              <Link href={`/login?next=/menu/${item._id}`} className="link-quiet mt-3 inline-block text-sm">
                Sign in to review →
              </Link>
            </div>
          ) : hasReviewed ? (
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5 text-sm text-emerald-800">
              Thank you — you have already reviewed this dish. Your feedback helps other guests.
            </div>
          ) : canReview ? (
            <ReviewForm menuItemId={item._id} />
          ) : (
            <div className="rounded-2xl border border-charcoal-100 bg-white p-5">
              <h3 className="text-base font-semibold text-charcoal-900">Reviews from real visits</h3>
              <p className="mt-1.5 text-sm text-charcoal-500">
                Once an order containing this dish is completed, you can publish a review from your
                dashboard or this page.
              </p>
              <Link href="/customer/orders" className="link-quiet mt-3 inline-block text-sm">
                View my orders →
              </Link>
            </div>
          )}
        </div>
      </section>

      {related.length ? (
        <section className="bg-cream-100/60 py-12">
          <div className="container-page">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-display text-2xl">You might also like</h2>
              <Link href={`/menu?category=${item.category?.slug || ""}`} className="link-quiet text-sm">
                More {item.category?.name || "dishes"}
              </Link>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((entry) => (
                <MenuCard key={entry._id} item={entry} currency={settings.currency} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
