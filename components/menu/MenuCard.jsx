import Image from "next/image";
import Link from "next/link";
import { Clock, Leaf, Utensils } from "lucide-react";
import { AddToCartButton } from "@/components/menu/AddToCartButton";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency } from "@/lib/utils";

export function MenuCard({ item, currency = "USD", priority = false }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-charcoal-100 bg-white shadow-soft transition duration-300 hover:-translate-y-0.5 hover:shadow-lift">
      <Link
        href={`/menu/${item._id}`}
        className="relative block aspect-[4/3] overflow-hidden bg-cream-100"
        aria-label={`View ${item.name}`}
      >
        {item.image ? (
          <Image
            src={item.image}
            alt={item.name}
            fill
            priority={priority}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-charcoal-300">
            <Utensils className="h-10 w-10" />
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {item.isVegetarian ? (
            <Badge tone="green" className="bg-white/95 backdrop-blur">
              <Leaf className="h-3 w-3" /> Veg
            </Badge>
          ) : null}
          {item.isAvailable === false ? (
            <Badge tone="red" className="bg-white/95 backdrop-blur">
              Sold out
            </Badge>
          ) : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {item.category?.name ? <p className="eyebrow">{item.category.name}</p> : null}
            <h3 className="mt-1.5 font-display text-lg leading-snug text-charcoal-900">
              <Link href={`/menu/${item._id}`} className="hover:text-burgundy-700">
                {item.name}
              </Link>
            </h3>
          </div>
          <p className="shrink-0 font-display text-lg text-burgundy-700">
            {formatCurrency(item.price, currency)}
          </p>
        </div>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-charcoal-500">
          {item.description}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-5">
          <span className="inline-flex items-center gap-1.5 text-xs text-charcoal-400">
            <Clock className="h-3.5 w-3.5" />
            {item.preparationTime ? `${item.preparationTime} min` : "Freshly made"}
          </span>
          <AddToCartButton item={item} disabled={item.isAvailable === false} />
        </div>
      </div>
    </article>
  );
}
