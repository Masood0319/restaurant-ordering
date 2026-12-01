import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

function hrefFor(basePath, params, page) {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "" || key === "page") return;
    search.set(key, String(value));
  });
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function Pagination({ page, pages, basePath, searchParams = {} }) {
  if (!pages || pages <= 1) return null;

  const current = Math.min(Math.max(1, Number(page) || 1), pages);
  const pageNumbers = [];
  const start = Math.max(1, current - 2);
  const end = Math.min(pages, start + 4);
  for (let index = start; index <= end; index += 1) pageNumbers.push(index);

  return (
    <nav
      className="flex flex-wrap items-center justify-between gap-3 border-t border-charcoal-100 px-5 py-4"
      aria-label="Pagination"
    >
      <p className="text-xs text-charcoal-400">
        Page {current} of {pages}
      </p>
      <div className="flex items-center gap-1.5">
        <Link
          href={hrefFor(basePath, searchParams, current - 1)}
          aria-disabled={current === 1}
          className={cn(
            "inline-flex h-9 items-center gap-1 rounded-lg border border-charcoal-200 px-3 text-xs font-medium text-charcoal-600 transition hover:bg-charcoal-50",
            current === 1 && "pointer-events-none opacity-40"
          )}
        >
          <ChevronLeft className="h-3.5 w-3.5" /> Prev
        </Link>
        {pageNumbers.map((pageNumber) => (
          <Link
            key={pageNumber}
            href={hrefFor(basePath, searchParams, pageNumber)}
            aria-current={pageNumber === current ? "page" : undefined}
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center rounded-lg border text-xs font-semibold transition",
              pageNumber === current
                ? "border-burgundy-600 bg-burgundy-600 text-cream-100"
                : "border-charcoal-200 text-charcoal-600 hover:bg-charcoal-50"
            )}
          >
            {pageNumber}
          </Link>
        ))}
        <Link
          href={hrefFor(basePath, searchParams, current + 1)}
          aria-disabled={current === pages}
          className={cn(
            "inline-flex h-9 items-center gap-1 rounded-lg border border-charcoal-200 px-3 text-xs font-medium text-charcoal-600 transition hover:bg-charcoal-50",
            current === pages && "pointer-events-none opacity-40"
          )}
        >
          Next <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </nav>
  );
}
