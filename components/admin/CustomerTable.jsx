"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Phone } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiFetch, errorMessage } from "@/lib/client";
import { formatCurrency, formatDate, formatDateTime, initials } from "@/lib/utils";

export function CustomerTable({ customers, currency }) {
  const router = useRouter();
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toggling, setToggling] = useState(false);

  async function openCustomer(customer) {
    setSelected(customer);
    setDetail(null);
    setLoading(true);
    try {
      const data = await apiFetch(`/api/users/${customer.id}`);
      setDetail(data);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  async function toggleActive() {
    if (!detail) return;
    setToggling(true);
    try {
      const data = await apiFetch(`/api/users/${detail.user.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !detail.user.isActive }),
      });
      setDetail((current) => ({ ...current, user: data.user }));
      toast.success(data.user.isActive ? "Customer reactivated." : "Customer deactivated.");
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setToggling(false);
    }
  }

  return (
    <>
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-base min-w-[760px]">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Contact</th>
                <th>Orders</th>
                <th>Spent</th>
                <th>Joined</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr
                  key={customer.id}
                  onClick={() => openCustomer(customer)}
                  className="cursor-pointer"
                >
                  <td>
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-burgundy-50 text-[11px] font-bold text-burgundy-700">
                        {initials(customer.fullName)}
                      </span>
                      <div>
                        <p className="font-medium text-charcoal-800">{customer.fullName}</p>
                        <p className="text-[11px] text-charcoal-400">{customer.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="text-xs text-charcoal-500">{customer.phone || "—"}</td>
                  <td>{customer.orderCount}</td>
                  <td className="font-medium">{formatCurrency(customer.totalSpent, currency)}</td>
                  <td className="text-xs text-charcoal-500">{formatDate(customer.createdAt)}</td>
                  <td>
                    {customer.isActive ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Active
                      </span>
                    ) : (
                      <span className="rounded-full bg-charcoal-100 px-2 py-0.5 text-[10px] font-semibold text-charcoal-500">
                        Inactive
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.fullName || "Customer"}
        description={selected?.email}
        size="lg"
        footer={
          detail ? (
            <button
              type="button"
              onClick={toggleActive}
              disabled={toggling}
              className="inline-flex h-10 items-center rounded-xl border border-charcoal-200 px-4 text-xs font-semibold text-charcoal-700 hover:bg-charcoal-50 disabled:opacity-60"
            >
              {detail.user.isActive ? "Deactivate account" : "Reactivate account"}
            </button>
          ) : null
        }
      >
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-3/4" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : detail ? (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-cream-50 px-4 py-3">
                <p className="text-[10px] uppercase tracking-wider text-charcoal-400">Orders</p>
                <p className="font-display text-xl text-charcoal-900">{detail.stats.orders}</p>
              </div>
              <div className="rounded-xl bg-cream-50 px-4 py-3">
                <p className="text-[10px] uppercase tracking-wider text-charcoal-400">
                  Lifetime spend
                </p>
                <p className="font-display text-xl text-charcoal-900">
                  {formatCurrency(detail.stats.spent, currency)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-sm text-charcoal-600">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-charcoal-400" />
                {detail.user.phone || "No phone"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-charcoal-400" />
                {detail.user.email}
              </span>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-charcoal-900">Recent orders</h3>
              {detail.orders.length ? (
                <ul className="mt-2 divide-y divide-charcoal-100 rounded-xl border border-charcoal-100">
                  {detail.orders.slice(0, 5).map((order) => (
                    <li key={order.id} className="flex items-center gap-2 px-3 py-2.5 text-xs">
                      <span className="font-medium text-charcoal-800">{order.orderNumber}</span>
                      <StatusBadge status={order.orderStatus} />
                      <span className="ml-auto text-charcoal-400">
                        {formatDateTime(order.createdAt)}
                      </span>
                      <span className="font-semibold text-charcoal-900">
                        {formatCurrency(order.totalAmount, currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-charcoal-400">No orders yet.</p>
              )}
            </div>

            <div>
              <h3 className="text-sm font-semibold text-charcoal-900">Reservations</h3>
              {detail.reservations.length ? (
                <ul className="mt-2 divide-y divide-charcoal-100 rounded-xl border border-charcoal-100">
                  {detail.reservations.slice(0, 5).map((reservation) => (
                    <li key={reservation.id} className="flex items-center gap-2 px-3 py-2.5 text-xs">
                      <span className="font-medium text-charcoal-800">
                        {reservation.reservationDate}
                      </span>
                      <span className="text-charcoal-400">{reservation.startTime}</span>
                      <span className="text-charcoal-500">{reservation.guestCount} guests</span>
                      <StatusBadge status={reservation.reservationStatus} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-charcoal-400">No reservations yet.</p>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-charcoal-500">Could not load this customer.</p>
        )}
      </Modal>
    </>
  );
}
