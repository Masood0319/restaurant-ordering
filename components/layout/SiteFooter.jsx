import Link from "next/link";
import { Clock, Facebook, Instagram, Mail, MapPin, Phone, Twitter } from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { formatTime12h, WEEKDAY_NAMES } from "@/lib/utils";

const EXPLORE = [
  { href: "/menu", label: "Full menu" },
  { href: "/reservations", label: "Reserve a table" },
  { href: "/about", label: "Our story" },
  { href: "/contact", label: "Contact us" },
  { href: "/login", label: "Sign in" },
];

export function SiteFooter({ settings }) {
  const today = new Date().getDay();
  const todayHours = settings.openingHours?.find((entry) => entry.day === today);

  const socials = [
    { href: settings.social?.instagram, label: "Instagram", Icon: Instagram },
    { href: settings.social?.facebook, label: "Facebook", Icon: Facebook },
    { href: settings.social?.x, label: "X", Icon: Twitter },
  ].filter((social) => social.href);

  return (
    <footer className="border-t border-charcoal-100 bg-charcoal-900 text-cream-200">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo variant="light" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-cream-200/70">
            {settings.tagline}. Wood-fired grills, slow-cooked classics, and a room made for long
            dinners.
          </p>
          {socials.length ? (
            <div className="mt-6 flex items-center gap-2.5">
              {socials.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-cream-200/20 text-cream-200/70 transition hover:border-gold-300 hover:text-gold-300"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          ) : null}
        </div>

        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">
            Explore
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {EXPLORE.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-cream-200/70 transition hover:text-cream-50"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">
            Visit
          </h3>
          <ul className="mt-4 space-y-3 text-sm text-cream-200/70">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              <span>
                {settings.addressLine}
                <br />
                {settings.city}
              </span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-gold-400" />
              <a href={`tel:${settings.phone}`} className="hover:text-cream-50">
                {settings.phone}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-gold-400" />
              <a href={`mailto:${settings.email}`} className="hover:text-cream-50">
                {settings.email}
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              <span>
                Today ·{" "}
                {todayHours?.closed
                  ? "Closed"
                  : `${formatTime12h(todayHours?.open || "11:30")} – ${formatTime12h(
                      todayHours?.close || "22:00"
                    )}`}
                <span className="mt-1 block text-xs text-cream-200/50">
                  {WEEKDAY_NAMES[today]} opening hours
                </span>
              </span>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">
            Opening hours
          </h3>
          <ul className="mt-4 space-y-1.5 text-sm text-cream-200/70">
            {(settings.openingHours || []).map((entry) => (
              <li key={entry.day} className="flex items-center justify-between gap-4">
                <span>{WEEKDAY_NAMES[entry.day].slice(0, 3)}</span>
                <span className={entry.closed ? "text-cream-200/40" : ""}>
                  {entry.closed
                    ? "Closed"
                    : `${formatTime12h(entry.open)} – ${formatTime12h(entry.close)}`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-cream-200/10">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-cream-200/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Saffron Table. All rights reserved.</p>
          <p className="flex items-center gap-3">
            <span>Prepared fresh daily</span>
            <span className="hidden h-1 w-1 rounded-full bg-gold-400 sm:block" />
            <Link href="/contact" className="hover:text-cream-100">
              Private dining &amp; events
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
