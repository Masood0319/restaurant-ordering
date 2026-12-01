"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Inbox } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/client";
import { useRealtime } from "@/hooks/useRealtime";
import { cn, relativeTime, titleCase } from "@/lib/utils";

export function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ notifications: [], unread: 0 });
  const [loading, setLoading] = useState(true);
  const containerRef = useRef(null);
  const router = useRouter();

  const load = useCallback(async () => {
    try {
      const payload = await apiFetch("/api/notifications");
      setData(payload);
    } catch {
      // Silent: the bell should never break a page.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useRealtime((event) => {
    if (event.event === "notification") {
      toast.info(event.data.title, { description: event.data.message });
      load();
    } else if (
      ["order:new", "order:status", "order:paid", "reservation:new", "reservation:status", "table:status"].includes(
        event.event
      )
    ) {
      load();
    }
  });

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  async function markAllRead() {
    try {
      await apiFetch("/api/notifications", { method: "PATCH" });
      setData((previous) => ({
        notifications: previous.notifications.map((item) => ({ ...item, isRead: true })),
        unread: 0,
      }));
      router.refresh();
    } catch (error) {
      toast.error(error.message);
    }
  }

  async function openNotification(notification) {
    setOpen(false);
    if (!notification.isRead) {
      try {
        await apiFetch(`/api/notifications/${notification.id}`, { method: "PATCH" });
        setData((previous) => ({
          notifications: previous.notifications.map((item) =>
            item.id === notification.id ? { ...item, isRead: true } : item
          ),
          unread: Math.max(0, previous.unread - 1),
        }));
      } catch {
        // Navigation still works if marking fails.
      }
    }
    if (notification.link) router.push(notification.link);
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={`Notifications${data.unread ? `, ${data.unread} unread` : ""}`}
        aria-expanded={open}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-charcoal-200 text-charcoal-500 transition hover:border-burgundy-200 hover:text-burgundy-700"
      >
        <Bell className="h-4 w-4" />
        {data.unread > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-burgundy-600 px-1 text-[10px] font-bold text-cream-100">
            {data.unread > 9 ? "9+" : data.unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 z-50 mt-2 w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-charcoal-100 bg-white shadow-lift">
          <div className="flex items-center justify-between border-b border-charcoal-100 px-4 py-3">
            <p className="text-sm font-semibold text-charcoal-900">Notifications</p>
            {data.unread > 0 ? (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-burgundy-700 hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            ) : null}
          </div>

          <div className="max-h-[360px] overflow-y-auto">
            {loading ? (
              <div className="space-y-3 p-4">
                {[0, 1, 2].map((row) => (
                  <div key={row} className="skeleton h-12 rounded-xl" />
                ))}
              </div>
            ) : data.notifications.length ? (
              <ul className="divide-y divide-charcoal-100">
                {data.notifications.map((notification) => (
                  <li key={notification.id}>
                    <button
                      type="button"
                      onClick={() => openNotification(notification)}
                      className={cn(
                        "flex w-full gap-3 px-4 py-3 text-left transition hover:bg-cream-50/70",
                        !notification.isRead && "bg-burgundy-50/40"
                      )}
                    >
                      <span
                        className={cn(
                          "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                          notification.isRead ? "bg-transparent" : "bg-burgundy-600"
                        )}
                      />
                      <span className="min-w-0">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-xs font-semibold text-charcoal-900">
                            {notification.title}
                          </span>
                          <span className="shrink-0 rounded-full bg-charcoal-50 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-charcoal-400">
                            {titleCase(notification.type)}
                          </span>
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-[11px] leading-relaxed text-charcoal-500">
                          {notification.message}
                        </span>
                        <span className="mt-1 block text-[10px] text-charcoal-400">
                          {relativeTime(notification.createdAt)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center px-4 py-10 text-center">
                <Inbox className="h-6 w-6 text-charcoal-300" />
                <p className="mt-2 text-sm font-medium text-charcoal-700">No notifications yet</p>
                <p className="mt-1 text-xs text-charcoal-400">
                  Order and reservation updates will appear here.
                </p>
              </div>
            )}
          </div>

          <div className="border-t border-charcoal-100 bg-cream-50/60 px-4 py-2.5 text-center">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[11px] font-medium text-charcoal-400 hover:text-burgundy-700"
            >
              Close
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
