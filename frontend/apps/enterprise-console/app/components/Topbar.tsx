"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Bell, Moon, Sun, Building2, LogOut, Settings, UserCircle } from "lucide-react";
import { useAppStore } from "../lib/store";
import { useAuth } from "./AuthProvider";
import CommandCenter from "./CommandCenter";
import { MobileSidebarButton } from "./Sidebar";

/** Tenant workspace options available for switching. */
const workspaces = [
  { id: "tenant-acme", label: "Acme Enterprise" },
  { id: "tenant-platform", label: "Platform Engineering" },
  { id: "tenant-preview", label: "Preview Environments" }
];

const ACTIVE_TENANT_STORAGE_KEY = "activeTenantId";

export default function Topbar({ onOpenNavigation }: { onOpenNavigation: () => void }) {
  const theme = useAppStore((state) => state.theme);
  const setTheme = useAppStore((state) => state.setTheme);
  const toggleTheme = useAppStore((state) => state.toggleTheme);
  const { user, session, logout } = useAuth();
  const [workspaceId, setWorkspaceId] = useState("tenant-acme");

  useEffect(() => {
    const stored = window.localStorage.getItem(ACTIVE_TENANT_STORAGE_KEY);
    if (stored) setWorkspaceId(stored);
  }, []);

  function switchWorkspace(value: string) {
    setWorkspaceId(value);
    window.localStorage.setItem(ACTIVE_TENANT_STORAGE_KEY, value);
  }

  return (
    <header className="border-b border-white/10 bg-neutral-950/95 px-6 py-4 backdrop-blur sm:px-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <MobileSidebarButton onClick={onOpenNavigation} />
          <div className="rounded-lg bg-neutral-900 p-3 text-slate-300 shadow-sm shadow-black/30">
            <Search className="h-5 w-5" />
          </div>
          <div className="hidden md:block">
            <p className="text-sm text-slate-400">AI Workflow Operating Platform</p>
            <h2 className="text-lg font-semibold text-white">{user?.name ?? user?.email ?? "Tenant Admin"}</h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 rounded-lg bg-neutral-900 px-3 py-2 text-sm text-slate-200">
            <Building2 className="h-4 w-4 text-cyan-200" />
            <select
              value={workspaceId}
              onChange={(event) => switchWorkspace(event.target.value)}
              className="bg-transparent text-sm text-slate-100 outline-none"
              aria-label="Switch workspace"
            >
              {workspaces.map((workspace) => (
                <option key={workspace.id} value={workspace.id} className="bg-neutral-950 text-slate-100">
                  {workspace.label}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2.5 text-sm text-slate-200 transition hover:bg-white/10">
            <Bell className="h-4 w-4" />
            Notifications
          </button>
          <CommandCenter />
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-neutral-900 text-slate-200 transition hover:bg-white/10"
            aria-label="Toggle dark mode"
          >
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <details className="relative">
            <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-lg bg-neutral-900 px-2.5 text-slate-200 transition hover:bg-white/10" aria-label="Open profile menu">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-300 text-xs font-semibold text-slate-950">
                {(user?.name ?? user?.email ?? "U").slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden text-sm font-medium lg:inline">{user?.name ?? "Profile"}</span>
            </summary>
            <div className="absolute right-0 z-30 mt-2 w-72 rounded-lg border border-white/10 bg-neutral-950 p-3 text-sm shadow-2xl shadow-black/40">
              <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-cyan-300 text-base font-semibold text-slate-950">
                  {(user?.name ?? user?.email ?? "U").slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-white">{user?.name ?? "Platform Admin"}</p>
                  <p className="truncate text-xs text-slate-400">{user?.role ?? "Platform Administrator"}</p>
                  <p className="truncate text-xs text-slate-500">{session?.tenant.name ?? user?.organization ?? "Enterprise"}</p>
                </div>
              </div>
              <label className="mt-3 grid gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                Theme
                <select value={theme} onChange={(event) => setTheme(event.target.value as "dark" | "light")} className="h-9 rounded-lg border border-white/10 bg-neutral-900 px-2 text-sm font-normal normal-case tracking-normal text-slate-100">
                  <option value="dark">Dark</option>
                  <option value="light">Light</option>
                </select>
              </label>
              <div className="mt-3 grid gap-1">
                <Link href="/settings" className="flex items-center gap-2 rounded-lg px-2 py-2 text-slate-200 hover:bg-white/10"><UserCircle className="h-4 w-4" /> Profile</Link>
                <Link href="/settings" className="flex items-center gap-2 rounded-lg px-2 py-2 text-slate-200 hover:bg-white/10"><Settings className="h-4 w-4" /> Settings</Link>
                <button type="button" onClick={logout} className="flex items-center gap-2 rounded-lg px-2 py-2 text-left text-rose-200 hover:bg-rose-500/10"><LogOut className="h-4 w-4" /> Logout</button>
              </div>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
