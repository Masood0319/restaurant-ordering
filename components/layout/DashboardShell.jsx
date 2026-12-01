"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarCheck,
  ChevronRight,
  LayoutDashboard,
  LayoutGrid,
  Menu,
  ReceiptText,
  Settings,
  Tags,
  UserCog,
  UserRound,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { NotificationsBell } from "@/components/navigation/NotificationsBell";
import { UserMenu } from "@/components/navigation/UserMenu";
import { cn, homeForRole } from "@/lib/utils";

const NAV = {
  admin: [
    {
      label: "Overview",
      items: [
        { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/admin/reports", label: "Reports", icon: BarChart3 },
      ],
    },
    {
      label: "Catalogue",
      items: [
        { href: "/admin/menu", label: "Menu items", icon: UtensilsCrossed },
        { href: "/admin/categories", label: "Categories", icon: Tags },
      ],
    },
    {
      label: "Service",
      items: [
        { href: "/admin/orders", label: "Orders", icon: ReceiptText },
        { href: "/admin/reservations", label: "Reservations", icon: CalendarCheck },
        { href: "/admin/tables", label: "Tables", icon: LayoutGrid },
      ],
    },
    {
      label: "People",
      items: [
        { href: "/admin/customers", label: "Customers", icon: Users },
        { href: "/admin/staff", label: "Staff", icon: UserCog },
        { href: "/admin/settings", label: "Settings", icon: Settings },
      ],
    },
  ],
  staff: [
    {
      label: "Service",
      items: [
        { href: "/staff/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/staff/orders", label: "Live orders", icon: ReceiptText },
        { href: "/staff/reservations", label: "Reservations", icon: CalendarCheck },
        { href: "/staff/tables", label: "Floor plan", icon: LayoutGrid },
      ],
    },
  ],
  customer: [
    {
      label: "My account",
      items: [
        { href: "/customer/dashboard", label: "Overview", icon: LayoutDashboard },
        { href: "/customer/orders", label: "My orders", icon: ReceiptText },
        { href: "/customer/reservations", label: "Reservations", icon: CalendarCheck },
      ],
    },
    {
      label: "Preferences",
      items: [
        { href: "/customer/profile", label: "Profile", icon: UserRound },
        { href: "/customer/settings", label: "Settings", icon: Settings },
      ],
    },
  ],
};

function SidebarContent({ user, pathname, onNavigate }) {
  const groups = NAV[user.role] || [];

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 py-6">
        <Logo variant="light" href={homeForRole(user.role)} />
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-6" aria-label="Workspace navigation">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-cream-200/40">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition",
                        active
                          ? "bg-cream-100/10 font-semibold text-cream-50"
                          : "text-cream-200/65 hover:bg-cream-100/5 hover:text-cream-100"
                      )}
                    >
                      <item.icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active ? "text-gold-300" : "text-cream-200/40 group-hover:text-gold-300"
                        )}
                      />
                      {item.label}
                      {active ? (
                        <ChevronRight className="ml-auto h-3.5 w-3.5 text-gold-300" />
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-cream-200/10 p-4">
        <div className="rounded-xl bg-cream-100/5 p-3.5">
          <p className="text-[10px] uppercase tracking-[0.18em] text-cream-200/40">Signed in</p>
          <p className="mt-1 truncate text-sm font-semibold text-cream-50">{user.fullName}</p>
          <p className="truncate text-[11px] text-cream-200/50">{user.email}</p>
          <span className="mt-2 inline-flex rounded-full bg-gold-400/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold-300">
            {user.role}
          </span>
        </div>
        <Link
          href="/"
          className="mt-3 block px-1 text-[11px] text-cream-200/50 transition hover:text-cream-100"
        >
          ← View the restaurant website
        </Link>
      </div>
    </div>
  );
}

export function DashboardShell({ user, children }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const flatItems = (NAV[user.role] || []).flatMap((group) => group.items);
  const current =
    flatItems.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`)) ||
    flatItems[0];

  return (
    <div className="min-h-screen bg-cream-50/50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-charcoal-900 lg:block">
        <SidebarContent user={user} pathname={pathname} />
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-charcoal-900/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative h-full w-72 max-w-[85%] bg-charcoal-900 shadow-lift">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-4 rounded-full p-2 text-cream-200/60 hover:bg-cream-100/10 hover:text-cream-100"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent
              user={user}
              pathname={pathname}
              onNavigate={() => setMobileOpen(false)}
            />
          </div>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-charcoal-100 bg-white/95 backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-charcoal-200 text-charcoal-600 lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-[11px] uppercase tracking-[0.16em] text-charcoal-400">
                  {user.role} workspace
                </p>
                <p className="truncate text-sm font-semibold text-charcoal-900">
                  {current?.label || "Dashboard"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <NotificationsBell />
              <span className="hidden h-5 w-px bg-charcoal-100 sm:block" />
              <UserMenu user={user} />
            </div>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
