import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  ChefHat,
  Clock,
  Flame,
  HeartHandshake,
  Leaf,
  MapPin,
  Phone,
  Quote,
  Star,
  Utensils,
} from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { MenuCard } from "@/components/menu/MenuCard";
import { AddToCartButton } from "@/components/menu/AddToCartButton";
import { Stars } from "@/components/common/Stars";
import {
  formatCurrency,
  formatTime12h,
  WEEKDAY_NAMES,
} from "@/lib/utils";

const HERO_STATS = [
  { icon: Flame, label: "Wood-fired grill" },
  { icon: Leaf, label: "Seasonal produce" },
  { icon: ChefHat, label: "House spice blends" },
];

export function HeroSection({ settings, rating }) {
  const today = new Date().getDay();
  const todayHours = settings.openingHours?.find((entry) => entry.day === today);

  return (
    <section className="relative isolate overflow-hidden bg-charcoal-900">
      <Image
        src="/images/hero-table.jpg"
        alt="A candlelit table at TarMasCafe set with grilled dishes and drinks"
        fill
        priority
        sizes="100vw"
        className="object-cover opacity-70"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-charcoal-900/95 via-charcoal-900/75 to-charcoal-900/25" />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-charcoal-900/80 to-transparent" />

      <div className="container-page relative py-20 sm:py-28 lg:py-36">
        <div className="max-w-2xl">
          <p className="eyebrow flex items-center gap-2 text-gold-300">
            <span className="h-px w-8 bg-gold-400/70" />
            Pakistani kitchen · Mardan
          </p>
          <h1 className="mt-5 font-display text-4xl leading-[1.04] text-cream-50 sm:text-5xl lg:text-[64px]">
            Delicious Food,
            <br />
            Exceptional Experiences.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-cream-200/80">
            {settings.description}
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <ButtonLink href="/menu" size="lg" variant="gold">
              Explore Menu
              <ArrowRight className="h-4 w-4" />
            </ButtonLink>
            <ButtonLink
              href="/reservations"
              size="lg"
              variant="outline"
              className="border-cream-200/25 bg-white/5 text-cream-100 hover:border-gold-300 hover:bg-white/10 hover:text-cream-50"
            >
              <CalendarCheck className="h-4 w-4" />
              Reserve a Table
            </ButtonLink>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs text-cream-200/70">
            {rating?.count ? (
              <span className="inline-flex items-center gap-2">
                <Stars rating={rating.average} size="h-3.5 w-3.5" />
                <span>
                  {rating.average} from {rating.count} verified review
                  {rating.count === 1 ? "" : "s"}
                </span>
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-gold-400" />
              Today{" "}
              {todayHours?.closed
                ? "closed"
                : `${formatTime12h(todayHours?.open)} – ${formatTime12h(todayHours?.close)}`}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-gold-400" />
              {settings.addressLine}
            </span>
          </div>
        </div>
      </div>

      <div className="relative border-t border-cream-200/10 bg-charcoal-900/50">
        <div className="container-page grid gap-4 py-5 sm:grid-cols-3">
          {HERO_STATS.map((stat) => (
            <div key={stat.label} className="flex items-center gap-3 text-cream-200/70">
              <stat.icon className="h-4 w-4 text-gold-400" />
              <span className="text-xs font-medium uppercase tracking-[0.16em]">{stat.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CategoriesSection({ categories }) {
  if (!categories?.length) return null;

  return (
    <section className="container-page py-16 sm:py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">The menu, by mood</p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl">Explore the kitchen</h2>
        </div>
        <Link href="/menu" className="link-quiet inline-flex items-center gap-1.5 text-sm">
          View the full menu <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="mt-9 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {categories.slice(0, 8).map((category, index) => (
          <Link
            key={category._id}
            href={`/menu?category=${category.slug}`}
            className="group relative overflow-hidden rounded-2xl bg-charcoal-900"
          >
            <div className="relative aspect-[4/5] sm:aspect-[4/3]">
              {category.image ? (
                <Image
                  src={category.image}
                  alt={category.name}
                  fill
                  sizes="(max-width: 640px) 50vw, 25vw"
                  className="object-cover opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-burgundy-800 text-cream-200/40">
                  <Utensils className="h-8 w-8" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-charcoal-900/90 via-charcoal-900/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <p className="font-display text-lg text-cream-50">{category.name}</p>
                <p className="mt-0.5 text-[11px] uppercase tracking-wider text-cream-200/60">
                  {category.itemCount} dish{category.itemCount === 1 ? "" : "es"}
                </p>
              </div>
              {index === 0 ? (
                <span className="absolute right-3 top-3 rounded-full bg-gold-400 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-charcoal-900">
                  Guest favourite
                </span>
              ) : null}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function PopularSection({ items, currency = "PKR" }) {
  if (!items?.length) return null;

  return (
    <section className="bg-cream-100/70 py-16 sm:py-20">
      <div className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Most loved</p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl">Popular on the table</h2>
          </div>
          <Link href="/menu?sort=popular" className="link-quiet inline-flex items-center gap-1.5 text-sm">
            See what’s trending <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.slice(0, 6).map((item) => (
            <MenuCard key={item._id} item={item} currency={currency} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function BestSellersSection({ items, currency = "PKR" }) {
  if (!items?.length) return null;

  return (
    <section className="container-page py-16 sm:py-20">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-3xl">
          <div className="relative aspect-[4/3]">
            <Image
              src={items[0].image || "/images/bbq-ribs.jpg"}
              alt={items[0].name}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div className="absolute bottom-4 left-4 rounded-2xl bg-white/95 px-4 py-3 shadow-lift backdrop-blur">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-600">
              Ordered most this month
            </p>
            <p className="mt-1 font-display text-lg text-charcoal-900">{items[0].name}</p>
          </div>
        </div>

        <div>
          <p className="eyebrow">Best sellers</p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl">
            The dishes our regulars order again
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-charcoal-500">
            Ranked from real orders placed at TarMasCafe — not a marketing list. Add one to your
            basket and we will fire it on the grill.
          </p>

          <ul className="mt-7 divide-y divide-charcoal-100 border-y border-charcoal-100">
            {items.slice(0, 4).map((item, index) => (
              <li key={item._id} className="flex items-center gap-4 py-4">
                <span className="font-display text-lg text-gold-600/80">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-charcoal-900">{item.name}</p>
                  <p className="mt-0.5 truncate text-xs text-charcoal-400">
                    {item.category?.name || "Kitchen favourite"} · {item.preparationTime || 20} min
                  </p>
                </div>
                <span className="font-display text-base text-burgundy-700">
                  {formatCurrency(item.price, currency)}
                </span>
                <AddToCartButton item={item} size="icon" variant="subtle" label="" disabled={!item.isAvailable} />
              </li>
            ))}
          </ul>

          <ButtonLink href="/menu" variant="outline" className="mt-7">
            Browse the full menu <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

export function StorySection({ settings }) {
  return (
    <section className="bg-charcoal-900 py-16 text-cream-100 sm:py-20">
      <div className="container-page grid items-center gap-12 lg:grid-cols-2">
        <div className="relative">
          <div className="relative aspect-[5/4] overflow-hidden rounded-3xl">
            <Image
              src="/images/interior.jpg"
              alt="The dining room at TarMasCafe"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div className="absolute -bottom-6 -right-2 hidden max-w-[210px] rounded-2xl border border-cream-200/15 bg-charcoal-800 p-4 shadow-lift sm:block">
            <p className="font-display text-2xl text-gold-300">2016</p>
            <p className="mt-1 text-xs leading-relaxed text-cream-200/60">
              The year we lit the grill on Nowshehara-Mardan Road.
            </p>
          </div>
        </div>

        <div>
          <p className="eyebrow text-gold-300">Our story</p>
          <h2 className="mt-2 font-display text-3xl text-cream-50 sm:text-4xl">
            A dining room built around the fire
          </h2>
          <div className="mt-5 space-y-4 text-sm leading-relaxed text-cream-200/70">
            <p>
              TarMasCafe began as a twelve-seat counter and a family book of spice blends. Today
              the room is bigger, but the cooking has not moved: whole spices toasted each morning,
              meat and vegetables over live coals, and sauces finished to order.
            </p>
            <p>
              We buy seasonally from local growers around Mardan, bake our own breads, and keep a short menu so
              every plate leaves the pass the way it should.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-3 gap-4 border-t border-cream-200/10 pt-6">
            {[
              { value: "120", label: "Seats across three rooms" },
              { value: "12", label: "House spice blends" },
              { value: "4.8", label: "Average guest rating" },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="font-display text-2xl text-gold-300">{stat.value}</p>
                <p className="mt-1 text-[11px] uppercase tracking-wider text-cream-200/50">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>

          <ButtonLink
            href="/about"
            variant="outline"
            className="mt-8 border-cream-200/25 bg-transparent text-cream-100 hover:border-gold-300 hover:bg-white/5 hover:text-cream-50"
          >
            Read our story <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

const REASONS = [
  {
    icon: Flame,
    title: "Live-fire cooking",
    text: "Charcoal grills and a wood oven give every dish smoke, char and depth you cannot fake.",
  },
  {
    icon: Leaf,
    title: "Sourced with care",
    text: "Seasonal produce from farms around Mardan, fresh ingredients, and halal meats we can name.",
  },
  {
    icon: Clock,
    title: "Right on time",
    text: "Pickup in 25 minutes, delivery tracked live, and reservations held exactly as booked.",
  },
  {
    icon: HeartHandshake,
    title: "Service that remembers",
    text: "Allergies, anniversaries and favourite tables — tell us once and we will remember.",
  },
];

export function WhyChooseSection() {
  return (
    <section className="container-page py-16 sm:py-20">
      <div className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">Why choose us</p>
        <h2 className="mt-2 font-display text-3xl sm:text-4xl">Details you can taste</h2>
        <p className="mt-3 text-sm leading-relaxed text-charcoal-500">
          A neighbourhood restaurant with the standards of a special-occasion one.
        </p>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {REASONS.map((reason) => (
          <div key={reason.title} className="card h-full p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-burgundy-50 text-burgundy-700">
              <reason.icon className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-base font-semibold text-charcoal-900">{reason.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-charcoal-500">{reason.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function TestimonialsSection({ testimonials }) {
  return (
    <section className="bg-cream-100/70 py-16 sm:py-20">
      <div className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">From our guests</p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl">Table talk</h2>
          </div>
          <p className="max-w-xs text-xs leading-relaxed text-charcoal-400">
            Reviews are published from verified diners only, after a completed order.
          </p>
        </div>

        {testimonials?.length ? (
          <div className="mt-9 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.slice(0, 6).map((review) => (
              <figure key={review.id} className="card flex h-full flex-col p-6">
                <Quote className="h-6 w-6 text-gold-300" />
                <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-charcoal-600">
                  “{review.comment}”
                </blockquote>
                <figcaption className="mt-6 border-t border-charcoal-100 pt-4">
                  <Stars rating={review.rating} size="h-3.5 w-3.5" />
                  <p className="mt-2 text-sm font-semibold text-charcoal-900">
                    {review.customerName}
                  </p>
                  {review.dishName ? (
                    <p className="text-xs text-charcoal-400">Enjoyed the {review.dishName}</p>
                  ) : null}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="mt-9 rounded-2xl border border-dashed border-charcoal-200 bg-white/60 px-6 py-12 text-center">
            <Star className="mx-auto h-6 w-6 text-gold-400" />
            <h3 className="mt-3 text-base font-semibold text-charcoal-900">
              Be the first to leave a review
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-charcoal-500">
              Once you have enjoyed a meal, you can review any dish from your order history.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export function VisitSection({ settings }) {
  const today = new Date().getDay();

  return (
    <section className="container-page py-16 sm:py-20">
      <div className="grid overflow-hidden rounded-3xl border border-charcoal-100 shadow-card lg:grid-cols-2">
        <div className="bg-white p-8 sm:p-10">
          <p className="eyebrow">Opening hours</p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl">Pull up a chair</h2>
          <ul className="mt-6 divide-y divide-charcoal-100">
            {(settings.openingHours || []).map((entry) => (
              <li
                key={entry.day}
                className={`flex items-center justify-between py-2.5 text-sm ${
                  entry.day === today ? "font-semibold text-burgundy-700" : "text-charcoal-600"
                }`}
              >
                <span>{WEEKDAY_NAMES[entry.day]}</span>
                <span>{entry.closed ? "Closed" : `${formatTime12h(entry.open)} – ${formatTime12h(entry.close)}`}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-xs leading-relaxed text-charcoal-400">
            Kitchen closes 30 minutes before the dining room. For parties larger than{" "}
            {settings.maxGuestsPerReservation}, please call us directly.
          </p>
        </div>

        <div className="relative flex flex-col justify-between overflow-hidden bg-burgundy-600 p-8 text-cream-100 sm:p-10">
          <div className="absolute inset-0 surface-grain opacity-60" />
          <div className="relative">
            <p className="eyebrow text-gold-300">Find us</p>
            <h2 className="mt-2 font-display text-2xl text-cream-50 sm:text-3xl">
              {settings.addressLine}
            </h2>
            <p className="mt-1 text-sm text-cream-200/80">{settings.city}</p>

            <ul className="mt-7 space-y-3 text-sm text-cream-200/85">
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-gold-300" />
                <a href={`tel:${settings.phone}`} className="hover:text-white">
                  {settings.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-gold-300" />
                <a
                  href={settings.mapUrl || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white"
                >
                  Get directions
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-gold-300" />
                Reservations up to {settings.maxAdvanceDays} days ahead
              </li>
            </ul>
          </div>

          <div className="relative mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/reservations" variant="gold">
              Reserve a table
            </ButtonLink>
            <ButtonLink
              href="/contact"
              variant="outline"
              className="border-cream-200/30 bg-transparent text-cream-100 hover:border-cream-100 hover:bg-white/10 hover:text-white"
            >
              Private dining
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
