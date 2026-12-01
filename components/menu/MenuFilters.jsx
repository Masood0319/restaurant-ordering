"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Leaf, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const SORT_OPTIONS = [
  { value: "popular", label: "Most popular" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "newest", label: "Newest dishes" },
  { value: "name", label: "Name A–Z" },
];

export function MenuFilters({ categories = [], initial = {}, resultCount = 0 }) {
  const router = useRouter();
  const pathname = usePathname();

  const [q, setQ] = useState(initial.q || "");
  const [minPrice, setMinPrice] = useState(initial.minPrice || "");
  const [maxPrice, setMaxPrice] = useState(initial.maxPrice || "");

  const activeCount = [
    initial.q,
    initial.category,
    initial.minPrice,
    initial.maxPrice,
    initial.vegetarian,
    initial.available,
  ].filter(Boolean).length;

  function apply(overrides = {}) {
    const next = {
      q,
      category: initial.category || "",
      minPrice,
      maxPrice,
      vegetarian: initial.vegetarian || "",
      available: initial.available || "",
      sort: initial.sort || "",
      ...overrides,
    };

    const params = new URLSearchParams();
    Object.entries(next).forEach(([key, value]) => {
      if (value && value !== "all") params.set(key, value);
    });

    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  function clearAll() {
    setQ("");
    setMinPrice("");
    setMaxPrice("");
    router.push(pathname);
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          apply({ q });
        }}
        className="relative"
      >
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-300" />
        <input
          type="search"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Search dishes, ingredients…"
          aria-label="Search the menu"
          className="input pl-10 pr-24"
        />
        <Button type="submit" size="sm" className="absolute right-1.5 top-1/2 -translate-y-1/2">
          Search
        </Button>
      </form>

      <div className="flex items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal-400">
          <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          {activeCount ? (
            <span className="rounded-full bg-burgundy-600 px-1.5 text-[10px] text-cream-100">
              {activeCount}
            </span>
          ) : null}
        </p>
        {activeCount ? (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1 text-xs font-medium text-burgundy-700 hover:underline"
          >
            <X className="h-3 w-3" /> Clear all
          </button>
        ) : null}
      </div>

      <div>
        <p className="label">Category</p>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => apply({ category: "" })}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition",
              !initial.category
                ? "border-burgundy-600 bg-burgundy-600 text-cream-100"
                : "border-charcoal-200 bg-white text-charcoal-600 hover:border-burgundy-200"
            )}
          >
            All
          </button>
          {categories.map((category) => (
            <button
              key={category.slug}
              type="button"
              onClick={() =>
                apply({ category: initial.category === category.slug ? "" : category.slug })
              }
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition",
                initial.category === category.slug
                  ? "border-burgundy-600 bg-burgundy-600 text-cream-100"
                  : "border-charcoal-200 bg-white text-charcoal-600 hover:border-burgundy-200"
              )}
            >
              {category.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="label">Dietary</p>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { value: "", label: "All" },
            { value: "true", label: "Vegetarian" },
            { value: "false", label: "Non-veg" },
          ].map((option) => (
            <button
              key={option.label}
              type="button"
              onClick={() => apply({ vegetarian: option.value })}
              className={cn(
                "inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium transition",
                (initial.vegetarian || "") === option.value
                  ? "border-burgundy-600 bg-burgundy-50 text-burgundy-700"
                  : "border-charcoal-200 bg-white text-charcoal-600 hover:border-burgundy-200"
              )}
            >
              {option.value === "true" ? <Leaf className="h-3 w-3" /> : null}
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          apply({ minPrice, maxPrice });
        }}
      >
        <p className="label">Price range</p>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            step="0.5"
            inputMode="decimal"
            value={minPrice}
            onChange={(event) => setMinPrice(event.target.value)}
            placeholder="Min"
            aria-label="Minimum price"
            className="input"
          />
          <span className="text-charcoal-300">–</span>
          <input
            type="number"
            min="0"
            step="0.5"
            inputMode="decimal"
            value={maxPrice}
            onChange={(event) => setMaxPrice(event.target.value)}
            placeholder="Max"
            aria-label="Maximum price"
            className="input"
          />
          <Button type="submit" size="sm" variant="outline">
            Go
          </Button>
        </div>
      </form>

      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-charcoal-200 bg-white px-3 py-2.5 text-sm text-charcoal-600">
        <input
          type="checkbox"
          checked={initial.available !== "false"}
          onChange={(event) => apply({ available: event.target.checked ? "true" : "all" })}
          className="h-4 w-4 rounded border-charcoal-300 text-burgundy-600 focus:ring-burgundy-500"
        />
        Show available dishes only
      </label>

      <div>
        <label className="label" htmlFor="menu-sort">
          Sort by
        </label>
        <select
          id="menu-sort"
          className="input"
          value={initial.sort || "popular"}
          onChange={(event) => apply({ sort: event.target.value })}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <p className="border-t border-charcoal-100 pt-4 text-xs text-charcoal-400">
        {resultCount} {resultCount === 1 ? "dish" : "dishes"} on the menu
      </p>
    </div>
  );
}
