import Image from "next/image";
import {
  Award,
  ChefHat,
  Flame,
  HeartHandshake,
  Leaf,
  Sparkles,
  Users,
} from "lucide-react";
import { getPublicSettingsSafe } from "@/lib/settings";
import { ButtonLink } from "@/components/ui/Button";
import { formatTime12h, WEEKDAY_NAMES } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Our story",
  description:
    "TarMasCafe is a Pakistani kitchen and grill in Mardan, KP, Pakistan, built around live fire and seasonal produce.",
};

const VALUES = [
  {
    icon: Flame,
    title: "Fire first",
    text: "Charcoal grills, a wood oven and cast iron. We cook the way our grandmothers did, with better ventilation.",
  },
  {
    icon: Leaf,
    title: "Seasonal and local",
    text: "Weekly visits to farms around Mardan decide the vegetable dishes. The menu changes with what is good.",
  },
  {
    icon: HeartHandshake,
    title: "Hospitality as craft",
    text: "Our floor team is trained on the spice ledger, so they can guide allergies and heat levels with confidence.",
  },
];

const MILESTONES = [
  { year: "2016", title: "Twelve seats on Nowshehara-Mardan Road", text: "A counter, a tandoor and a hand-written menu." },
  { year: "2019", title: "The grill room", text: "We added a charcoal grill and a proper bar programme." },
  { year: "2022", title: "Private dining", text: "The TarMasCafe dining room opened for 24 guests and chef's tables." },
  { year: "2026", title: "Online, properly", text: "Delivery, pickup and reservations in one platform." },
];

export default async function AboutPage() {
  const settings = await getPublicSettingsSafe();

  return (
    <>
      <section className="relative isolate overflow-hidden bg-charcoal-900">
        <Image
          src="/images/interior.jpg"
          alt="The TarMasCafe dining room"
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal-900 via-charcoal-900/70 to-charcoal-900/30" />
        <div className="container-page relative py-24 sm:py-32">
          <p className="eyebrow text-gold-300">Since 2016</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl leading-tight text-cream-50 sm:text-5xl lg:text-6xl">
            A neighbourhood restaurant with a fire in the middle of it.
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-cream-200/80">
            {settings.description}
          </p>
        </div>
      </section>

      <section className="container-page grid gap-12 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-20">
        <div>
          <p className="eyebrow">The kitchen</p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl">
            Spices toasted daily, sauces finished to order
          </h2>
          <div className="mt-5 space-y-4 text-sm leading-relaxed text-charcoal-600">
            <p>
              Our executive chef, Ishaan Rao, grew up between Hyderabad and his mother’s kitchen in
              Mardan. The menu at TarMasCafe is a conversation with Pashtun and regional Pakistani cooking,
              bringing the precision of Hyderabadi biryani and the generosity of a family table.
            </p>
            <p>
              Everything begins with the spice ledger — twelve house blends, ground in small batches
              each morning. Meat is marinated overnight, breads are proved in-house, and the
              biryani is sealed and finished on the bone.
            </p>
            <p>
              We keep the dining room warm, the music low and the service attentive without being
              fussy. Whether you are here for a quick lunch or a long anniversary dinner, the room
              is built to let you stay a while.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              { icon: Award, label: "Bib Gourmand", value: "2024 & 2025" },
              { icon: ChefHat, label: "Kitchen brigade", value: "18 chefs" },
              { icon: Users, label: "Seats", value: "120 guests" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-charcoal-100 bg-white p-4">
                <stat.icon className="h-4 w-4 text-gold-600" />
                <p className="mt-3 text-lg font-semibold text-charcoal-900">{stat.value}</p>
                <p className="text-xs text-charcoal-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl">
            <Image
              src="/images/hero-table.jpg"
              alt="Dishes on the pass at TarMasCafe"
              fill
              sizes="(max-width: 1024px) 100vw, 45vw"
              className="object-cover"
            />
          </div>
          <div className="rounded-2xl bg-burgundy-600 p-6 text-cream-100">
            <Sparkles className="h-5 w-5 text-gold-300" />
            <p className="mt-3 font-display text-xl text-cream-50">
              “If it would not be good enough for our own table, it does not leave the pass.”
            </p>
            <p className="mt-3 text-xs uppercase tracking-[0.2em] text-cream-200/60">
              Ishaan Rao · Executive chef
            </p>
          </div>
        </div>
      </section>

      <section className="bg-cream-100/70 py-16">
        <div className="container-page">
          <p className="eyebrow">What we care about</p>
          <h2 className="mt-2 font-display text-3xl">Three things, every service</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            {VALUES.map((value) => (
              <div key={value.title} className="card h-full p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-burgundy-50 text-burgundy-700">
                  <value.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-charcoal-900">{value.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-500">{value.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="eyebrow">Our timeline</p>
            <h2 className="mt-2 font-display text-3xl">Ten years at the same address</h2>
            <p className="mt-3 text-sm leading-relaxed text-charcoal-500">
              We have grown slowly, kept the same grill, and only changed what needed changing.
            </p>
          </div>
          <ol className="space-y-0 border-l border-charcoal-200">
            {MILESTONES.map((milestone) => (
              <li key={milestone.year} className="relative pb-8 pl-7 last:pb-0">
                <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-burgundy-600" />
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">
                  {milestone.year}
                </p>
                <p className="mt-1 text-base font-semibold text-charcoal-900">{milestone.title}</p>
                <p className="mt-1 text-sm text-charcoal-500">{milestone.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-charcoal-100 bg-white py-14">
        <div className="container-page grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-2xl">Come and see us</h2>
            <p className="mt-2 text-sm text-charcoal-500">
              {settings.addressLine} · {settings.city}
            </p>
            <ul className="mt-5 space-y-1.5 text-sm text-charcoal-600">
              {settings.openingHours.map((entry) => (
                <li key={entry.day} className="flex max-w-xs justify-between gap-4">
                  <span>{WEEKDAY_NAMES[entry.day]}</span>
                  <span className={entry.closed ? "text-charcoal-300" : ""}>
                    {entry.closed
                      ? "Closed"
                      : `${formatTime12h(entry.open)} – ${formatTime12h(entry.close)}`}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-wrap items-center gap-3 lg:justify-end">
            <ButtonLink href="/reservations" size="lg">
              Reserve a table
            </ButtonLink>
            <ButtonLink href="/menu" size="lg" variant="outline">
              Explore the menu
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
