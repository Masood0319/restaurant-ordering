import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { getPublicSettingsSafe } from "@/lib/settings";
import { ContactForm } from "@/components/forms/ContactForm";
import { formatTime12h, WEEKDAY_NAMES } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Contact",
  description: "Find TarMasCafe on Nowshehara-Mardan Road in Mardan, call us, or send the team a message.",
};

export default async function ContactPage() {
  const settings = await getPublicSettingsSafe();
  const today = new Date().getDay();
  const todayHours = settings.openingHours.find((entry) => entry.day === today);

  return (
    <>
      <section className="border-b border-charcoal-100 bg-cream-100/70">
        <div className="container-page py-12 sm:py-16">
          <p className="eyebrow">Contact</p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl">Come in, call, or write</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-charcoal-500">
            For reservations, private dining, allergies or anything else, the quickest route is a
            phone call. Otherwise send us a note and the team will reply within a business day.
          </p>
        </div>
      </section>

      <section className="container-page grid items-start gap-8 py-10 lg:grid-cols-[1fr_1.3fr] lg:py-14">
        <div className="space-y-4">
          <div className="card divide-y divide-charcoal-100">
            <div className="flex gap-3 p-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-burgundy-50 text-burgundy-700">
                <MapPin className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs uppercase tracking-wider text-charcoal-400">Address</p>
                <p className="mt-1 text-sm font-medium text-charcoal-800">{settings.addressLine}</p>
                <p className="text-sm text-charcoal-500">{settings.city}</p>
                {settings.mapUrl ? (
                  <a
                    href={settings.mapUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="link-quiet mt-1.5 inline-block text-xs"
                  >
                    Open in maps →
                  </a>
                ) : null}
              </div>
            </div>
            <div className="flex gap-3 p-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-burgundy-50 text-burgundy-700">
                <Phone className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs uppercase tracking-wider text-charcoal-400">Reservations</p>
                <a href={`tel:${settings.phone}`} className="mt-1 block text-sm font-medium text-charcoal-800 hover:text-burgundy-700">
                  {settings.phone}
                </a>
                <p className="text-xs text-charcoal-400">Daily, 10:00 – 21:00</p>
              </div>
            </div>
            <div className="flex gap-3 p-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-burgundy-50 text-burgundy-700">
                <Mail className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs uppercase tracking-wider text-charcoal-400">Email</p>
                <a
                  href={`mailto:${settings.email}`}
                  className="mt-1 block text-sm font-medium text-charcoal-800 hover:text-burgundy-700"
                >
                  {settings.email}
                </a>
                <p className="text-xs text-charcoal-400">Private dining &amp; press</p>
              </div>
            </div>
            <div className="flex gap-3 p-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-burgundy-50 text-burgundy-700">
                <Clock className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs uppercase tracking-wider text-charcoal-400">Today</p>
                <p className="mt-1 text-sm font-medium text-charcoal-800">
                  {todayHours?.closed
                    ? "Closed"
                    : `${formatTime12h(todayHours?.open)} – ${formatTime12h(todayHours?.close)}`}
                </p>
                <p className="text-xs text-charcoal-400">
                  {WEEKDAY_NAMES[today]} · kitchen closes 30 min earlier
                </p>
              </div>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="bg-burgundy-600 px-5 py-4 text-cream-100">
              <p className="font-display text-lg text-cream-50">Private dining</p>
              <p className="mt-1 text-xs text-cream-200/70">
                The TarMasCafe dining room seats up to 24 guests with a set menu.
              </p>
            </div>
            <div className="p-5">
              <ul className="space-y-2 text-xs leading-relaxed text-charcoal-500">
                <li>· Buyouts and chef’s tables available Sunday to Thursday.</li>
                <li>· Dietary requirements handled with 48 hours notice.</li>
                <li>· Capacity holds are confirmed with a deposit.</li>
              </ul>
            </div>
          </div>
        </div>

        <div>
          <h2 className="font-display text-2xl">Send a message</h2>
          <p className="mt-1 text-sm text-charcoal-500">
            Include your preferred date and party size for events.
          </p>
          <div className="mt-5">
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
