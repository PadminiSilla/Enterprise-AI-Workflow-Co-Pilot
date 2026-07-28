"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { BellRing, CheckCircle2 } from "lucide-react";
import { useAppStore, type NotificationMessage } from "../lib/store";

type NotificationFilter = "all" | NonNullable<NotificationMessage["type"]>;

const filters: NotificationFilter[] = ["all", "success", "warning", "error", "ai-recommendation", "system-event"];

function notificationTone(type: NotificationFilter) {
  if (type === "success") return "bg-emerald-300";
  if (type === "warning" || type === "ai-recommendation") return "bg-amber-300";
  if (type === "error") return "bg-rose-400";
  return "bg-cyan-300";
}

export default function NotificationPanel() {
  const notifications = useAppStore((state) => state.notifications);
  const markNotificationRead = useAppStore((state) => state.markNotificationRead);
  const markAllNotificationsRead = useAppStore((state) => state.markAllNotificationsRead);
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const visible = useMemo(() => notifications.filter((notification) => filter === "all" || notification.type === filter), [filter, notifications]);

  if (notifications.length === 0) return null;

  return (
    <aside className="mx-6 mb-6 mt-6 rounded-lg border border-slate-800/80 bg-slate-950/90 p-4 text-slate-300 shadow-xl shadow-slate-950/40 sm:mx-4" aria-label="Enterprise notification center">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-sm font-semibold text-slate-100">
          <BellRing className="h-4 w-4 text-cyan-300" aria-hidden="true" />
          Notification Center
          <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs text-slate-300">{notifications.filter((item) => !item.read).length} unread</span>
        </div>
        <button type="button" onClick={markAllNotificationsRead} className="inline-flex h-8 items-center gap-2 rounded-lg border border-white/10 px-3 text-xs font-medium text-slate-100 hover:bg-white/10">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Mark all read
        </button>
      </div>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Notification filters">
        {filters.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={filter === item}
            onClick={() => setFilter(item)}
            className={clsx(
              "rounded-lg border px-2.5 py-1 text-xs font-medium capitalize transition",
              filter === item ? "border-cyan-300/50 bg-cyan-300/10 text-cyan-200" : "border-white/10 text-slate-400 hover:bg-white/10 hover:text-white"
            )}
          >
            {item.replace("-", " ")}
          </button>
        ))}
      </div>
      <div className="grid gap-3">
        {visible.map((notification) => (
          <article key={notification.id} className={clsx("rounded-lg border border-white/10 bg-slate-900/80 p-4", !notification.read && "ring-1 ring-cyan-300/30")}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="inline-flex items-center gap-2 text-sm font-medium text-white">
                  <span className={clsx("h-2.5 w-2.5 rounded-full", notificationTone(notification.type ?? "system-event"))} aria-hidden="true" />
                  {notification.title ?? "Platform notification"}
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-300">{notification.message}</p>
                <p className="mt-2 text-xs text-slate-500">{notification.timestamp}</p>
              </div>
              <button type="button" onClick={() => markNotificationRead(notification.id)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-100 hover:bg-white/10">
                {notification.read ? "Read" : "Mark read"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </aside>
  );
}
