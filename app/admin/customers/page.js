import { Search, Users } from "lucide-react";
import { connectDB } from "@/lib/mongodb";
import { getPublicSettingsSafe } from "@/lib/settings";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { Button } from "@/components/ui/Button";
import { CustomerTable } from "@/components/admin/CustomerTable";
import { publicUser } from "@/lib/serialize";
import Order from "@/models/Order";
import User from "@/models/User";

export const dynamic = "force-dynamic";

export const metadata = { title: "Customers" };

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export default async function AdminCustomersPage({ searchParams }) {
  const [params, settings] = await Promise.all([searchParams, getPublicSettingsSafe()]);
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const page = Math.max(1, Number(params.page) || 1);
  const limit = 12;

  await connectDB();
  const filter = { role: "customer" };
  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ fullName: regex }, { email: regex }, { phone: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  const stats = await Order.aggregate([
    {
      $match: {
        customer: { $in: users.map((user) => user._id) },
        orderStatus: { $ne: "cancelled" },
      },
    },
    {
      $group: {
        _id: "$customer",
        orders: { $sum: 1 },
        spent: { $sum: "$totalAmount" },
      },
    },
  ]);
  const statMap = new Map(stats.map((row) => [String(row._id), row]));

  const customers = users.map((user) => ({
    ...publicUser(user),
    orderCount: statMap.get(String(user._id))?.orders || 0,
    totalSpent: Math.round((statMap.get(String(user._id))?.spent || 0) * 100) / 100,
  }));

  const pages = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      <PageHeader
        eyebrow="People"
        title="Customers"
        description={`${total} registered customer${total === 1 ? "" : "s"}. Click a customer to see their orders and bookings.`}
        actions={
          <form action="/admin/customers" method="get" className="flex gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-charcoal-400" />
              <input
                name="q"
                defaultValue={q}
                placeholder="Name, email or phone"
                className="h-10 w-full rounded-xl border border-charcoal-200 bg-white pl-9 pr-3 text-sm sm:w-64"
              />
            </div>
            <Button type="submit" size="sm" variant="outline">
              Search
            </Button>
          </form>
        }
      />

      {customers.length ? (
        <>
          <CustomerTable customers={customers} currency={settings.currency} />
          <div className="card mt-4 overflow-hidden">
            <Pagination page={page} pages={pages} basePath="/admin/customers" searchParams={params} />
          </div>
        </>
      ) : (
        <EmptyState
          icon={Users}
          title={q ? "No customers match" : "No customers yet"}
          description={
            q
              ? "Try a different name, email or phone number."
              : "Customers appear here as soon as they create an account."
          }
        />
      )}
    </div>
  );
}
