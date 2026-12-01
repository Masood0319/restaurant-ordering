"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShoppingBag, X } from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { Button, ButtonLink } from "@/components/ui/Button";
import { UserMenu } from "@/components/navigation/UserMenu";
import { useCart } from "@/context/CartProvider";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/reservations", label: "Reservations" },
  { href: "/about", label: "Our story" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ user }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { count, ready } = useCart();

  const isActive = (href) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-40 border-b border-charcoal-100 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="container-page flex h-16 items-center justify-between gap-3 lg:h-20">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "relative rounded-lg px-3.5 py-2 text-sm font-medium transition",
                isActive(link.href)
                  ? "text-burgundy-700"
                  : "text-charcoal-600 hover:bg-cream-100/70 hover:text-charcoal-900"
              )}
            >
              {link.label}
              {isActive(link.href) ? (
                <span className="absolute inset-x-3.5 -bottom-0.5 h-0.5 rounded-full bg-burgundy-600" />
              ) : null}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/cart"
            aria-label={`Shopping cart${count ? `, ${count} items` : ""}`}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-charcoal-200 text-charcoal-600 transition hover:border-burgundy-200 hover:text-burgundy-700"
          >
            <ShoppingBag className="h-4 w-4" />
            {ready && count > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-burgundy-600 px-1 text-[10px] font-bold text-cream-100">
                {count > 9 ? "9+" : count}
              </span>
            ) : null}
          </Link>

          {user ? (
            <div className="hidden sm:block">
              <UserMenu user={user} />
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <ButtonLink href="/login" variant="ghost" size="sm">
                Sign in
              </ButtonLink>
              <ButtonLink href="/register" variant="primary" size="sm">
                Create account
              </ButtonLink>
            </div>
          )}

          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-charcoal-200 text-charcoal-700 lg:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((value) => !value)}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="border-t border-charcoal-100 bg-white lg:hidden">
          <nav className="container-page flex flex-col gap-1 py-4" aria-label="Mobile navigation">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "rounded-xl px-3 py-2.5 text-sm font-medium",
                  isActive(link.href)
                    ? "bg-burgundy-50 text-burgundy-700"
                    : "text-charcoal-600 hover:bg-cream-100/70"
                )}
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-3 grid gap-2 border-t border-charcoal-100 pt-3">
              {user ? (
                <ButtonLink
                  href={
                    user.role === "admin"
                      ? "/admin/dashboard"
                      : user.role === "staff"
                        ? "/staff/dashboard"
                        : "/customer/dashboard"
                  }
                  variant="subtle"
                  size="md"
                  onClick={() => setMobileOpen(false)}
                >
                  {user.fullName.split(" ")[0]}’s dashboard
                </ButtonLink>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <ButtonLink href="/login" variant="outline" onClick={() => setMobileOpen(false)}>
                    Sign in
                  </ButtonLink>
                  <ButtonLink href="/register" onClick={() => setMobileOpen(false)}>
                    Create account
                  </ButtonLink>
                </div>
              )}
              <ButtonLink
                href="/reservations"
                variant="gold"
                onClick={() => setMobileOpen(false)}
              >
                Reserve a table
              </ButtonLink>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
