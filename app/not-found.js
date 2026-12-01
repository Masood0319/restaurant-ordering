import Link from "next/link";
import { Utensils } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Logo } from "@/components/common/Logo";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-cream-50 px-4 text-center">
      <Logo />
      <span className="mt-10 flex h-14 w-14 items-center justify-center rounded-full bg-burgundy-50 text-burgundy-600">
        <Utensils className="h-6 w-6" />
      </span>
      <p className="eyebrow mt-5">404</p>
      <h1 className="mt-2 font-display text-3xl">This table isn’t set</h1>
      <p className="mt-2 max-w-sm text-sm text-charcoal-500">
        The page you were looking for has moved or never existed. The menu, however, is right where
        you left it.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <ButtonLink href="/">Back to home</ButtonLink>
        <ButtonLink href="/menu" variant="outline">
          Explore the menu
        </ButtonLink>
      </div>
      <Link href="/contact" className="mt-6 text-xs text-charcoal-400 hover:text-burgundy-700">
        Need help? Contact the restaurant
      </Link>
    </div>
  );
}
