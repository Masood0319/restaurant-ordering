"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  ReceiptText,
  Settings,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/client";
import { homeForRole, initials } from "@/lib/utils";

export function UserMenu({ user, variant = "light" }) {
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const containerRef = useRef(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function signOut() {
    setSigningOut(true);
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
      toast.success("You have been signed out.");
      router.push("/");
      router.refresh();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSigningOut(false);
      setOpen(false);
    }
  }

  const links =
    user.role === "admin"
      ? [
          { href: "/admin/dashboard", label: "Admin dashboard", icon: LayoutDashboard },
          { href: "/admin/settings", label: "Restaurant settings", icon: Settings },
          { href: "/customer/profile", label: "My profile", icon: UserRound },
        ]
      : user.role === "staff"
        ? [
            { href: "/staff/dashboard", label: "Staff dashboard", icon: LayoutDashboard },
            { href: "/staff/orders", label: "Live orders", icon: ReceiptText },
            { href: "/customer/profile", label: "My profile", icon: UserRound },
          ]
        : [
            { href: "/customer/dashboard", label: "My dashboard", icon: LayoutDashboard },
            { href: "/customer/orders", label: "My orders", icon: ReceiptText },
            { href: "/customer/reservations", label: "My reservations", icon: CalendarCheck },
            { href: "/customer/profile", label: "Profile", icon: UserRound },
            { href: "/customer/settings", label: "Settings", icon: Settings },
          ];

  const triggerStyles =
    variant === "dark"
      ? "border-cream-200/20 bg-white/5 text-cream-100 hover:bg-white/10"
      : "border-charcoal-200 bg-white text-charcoal-700 hover:bg-charcoal-50";

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`flex h-10 items-center gap-2 rounded-full border pl-1.5 pr-3 text-sm font-medium transition ${triggerStyles}`}
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-burgundy-600 text-[11px] font-bold text-cream-100">
          {initials(user.fullName)}
        </span>
        <span className="hidden max-w-[110px] truncate sm:block">{user.fullName.split(" ")[0]}</span>
        <ChevronDown className="h-3.5 w-3.5 opacity-70" />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-charcoal-100 bg-white shadow-lift"
        >
          <div className="border-b border-charcoal-100 px-4 py-3">
            <p className="truncate text-sm font-semibold text-charcoal-900">{user.fullName}</p>
            <p className="truncate text-xs text-charcoal-400">{user.email}</p>
            <span className="mt-2 inline-flex rounded-full bg-burgundy-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-burgundy-700">
              {user.role}
            </span>
          </div>
          <div className="p-1.5">
            {links.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-charcoal-600 transition hover:bg-charcoal-50 hover:text-charcoal-900"
                >
                  <Icon className="h-4 w-4 text-charcoal-400" />
                  {link.label}
                </Link>
              );
            })}
          </div>
          <div className="border-t border-charcoal-100 p-1.5">
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" />
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
          <Link
            href={homeForRole(user.role)}
            className="block border-t border-charcoal-100 bg-cream-50/60 px-4 py-2.5 text-[11px] font-medium text-charcoal-400 hover:text-burgundy-700"
          >
            Open {user.role} workspace →
          </Link>
        </div>
      ) : null}
    </div>
  );
}
