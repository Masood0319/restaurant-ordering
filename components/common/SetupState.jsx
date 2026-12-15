import { Database, FileText, Terminal } from "lucide-react";

export function SetupState({ title = "Connect the database to load the restaurant" }) {
  return (
    <section className="container-page py-20">
      <div className="mx-auto max-w-2xl rounded-3xl border border-charcoal-100 bg-cream-50 p-8 shadow-soft sm:p-10">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-burgundy-600 text-cream-100">
          <Database className="h-5 w-5" />
        </span>
        <h1 className="mt-5 font-display text-2xl text-charcoal-900">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-charcoal-600">
          The application is built and running, but it cannot reach MongoDB yet. Add a
          connection string and seed the restaurant data to see the full experience.
        </p>
        <ol className="mt-6 space-y-4 text-sm text-charcoal-700">
          <li className="flex gap-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-burgundy-700 shadow-sm">
              1
            </span>
            <span>
              Copy <code className="rounded bg-white px-1.5 py-0.5 text-xs">.env.example</code> to{" "}
              <code className="rounded bg-white px-1.5 py-0.5 text-xs">.env.local</code> and set{" "}
              <code className="rounded bg-white px-1.5 py-0.5 text-xs">MONGODB_URI</code> plus a
              32+ character <code className="rounded bg-white px-1.5 py-0.5 text-xs">AUTH_SECRET</code>.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-burgundy-700 shadow-sm">
              2
            </span>
            <span className="flex flex-wrap items-center gap-2">
              <Terminal className="h-4 w-4 text-gold-600" />
              Once MongoDB is connected, a starter menu is created automatically if the menu is
              empty. The full demo seed is optional and resets restaurant data.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-burgundy-700 shadow-sm">
              3
            </span>
            <span className="flex flex-wrap items-center gap-2">
              <FileText className="h-4 w-4 text-gold-600" />
              Restart <code className="rounded bg-white px-1.5 py-0.5 text-xs">npm run dev</code>{" "}
              and register a customer account to place an order.
            </span>
          </li>
        </ol>
        <p className="mt-6 rounded-xl bg-white px-4 py-3 text-xs leading-relaxed text-charcoal-500">
          No MongoDB installed? Run <code className="font-semibold">npm run dev:local</code> to
          start an in-memory database with demo data (development only).
        </p>
      </div>
    </section>
  );
}
