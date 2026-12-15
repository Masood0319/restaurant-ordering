import Image from "next/image";
import Link from "next/link";
import { Flame, Leaf, Sparkles } from "lucide-react";
import { Logo } from "@/components/common/Logo";

export default function AuthLayout({ children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-charcoal-900 lg:block">
        <Image
          src="/images/hero-table.jpg"
          alt="The TarMasCafe dining room"
          fill
          priority
          sizes="50vw"
          className="object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal-900 via-charcoal-900/75 to-charcoal-900/30" />
        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <Logo variant="light" />
          <div className="max-w-md">
            <p className="eyebrow text-gold-300">Pakistani kitchen</p>
            <h2 className="mt-3 font-display text-4xl leading-tight text-cream-50 xl:text-5xl">
              Your table, your order, remembered.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-cream-200/70">
              One account for reservations, live order tracking, saved addresses and reviews —
              wherever you join us from.
            </p>
            <ul className="mt-8 space-y-3 text-sm text-cream-200/80">
              {[
                { icon: Sparkles, text: "Track every order from the grill to your door" },
                { icon: Flame, text: "Reserve a specific table in a few taps" },
                { icon: Leaf, text: "Save dietary preferences for future visits" },
              ].map((item) => (
                <li key={item.text} className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-cream-200/20 text-gold-300">
                    <item.icon className="h-3.5 w-3.5" />
                  </span>
                  {item.text}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-cream-200/40">
            Nowshehara-Mardan Road · Mardan, KP, Pakistan
          </p>
        </div>
      </div>

      <div className="flex min-h-screen flex-col bg-cream-50/50">
        <div className="flex items-center justify-between px-6 py-5">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="ml-auto flex items-center gap-3 text-xs text-charcoal-400">
            <Link href="/menu" className="hover:text-burgundy-700">
              Menu
            </Link>
            <span className="h-3 w-px bg-charcoal-200" />
            <Link href="/" className="hover:text-burgundy-700">
              Back to site
            </Link>
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-14 pt-2 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  );
}
