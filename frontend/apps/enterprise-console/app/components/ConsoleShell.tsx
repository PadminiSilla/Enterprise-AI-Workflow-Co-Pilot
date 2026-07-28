"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import NotificationPanel from "./NotificationPanel";
import { useRealtimeUpdates } from "../lib/realtime";
import Breadcrumbs from "./Breadcrumbs";
import { useAuth } from "./AuthProvider";

export default function ConsoleShell({ children }: { children: ReactNode }) {
  useRealtimeUpdates();
  const { user, loading } = useAuth();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) window.location.assign("/401");
  }, [loading, user]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-200">
        <div className="rounded-lg border border-white/10 bg-neutral-950 p-5 text-sm">Validating enterprise session...</div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-5 text-slate-200">
        <section className="max-w-md rounded-lg border border-white/10 bg-neutral-950 p-5">
          <h1 className="text-xl font-semibold text-white">Authentication required</h1>
          <p className="mt-2 text-sm text-slate-400">Your session is missing or expired. Sign in to continue.</p>
          <Link href="/login" className="mt-4 inline-flex h-10 items-center rounded-lg bg-cyan-400 px-4 text-sm font-semibold text-slate-950">Sign in</Link>
        </section>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar mobileOpen={mobileSidebarOpen} onMobileClose={() => setMobileSidebarOpen(false)} />
      <div className="app-main">
        <Topbar onOpenNavigation={() => setMobileSidebarOpen(true)} />
        <Breadcrumbs />
        <main className="app-content">{children}</main>
        <NotificationPanel />
      </div>
    </div>
  );
}
