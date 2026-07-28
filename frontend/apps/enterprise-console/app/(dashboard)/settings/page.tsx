"use client";

import { useMemo, useState } from "react";
import { Bell, Bot, Keyboard, Lock, Moon, ShieldCheck, Sun, UserCircle } from "lucide-react";
import { ProductSurface, SurfaceHeader } from "../../components/platform/PlatformPrimitives";
import { useAuth } from "../../components/AuthProvider";
import { useAppStore } from "../../lib/store";

const tabs = [
  { id: "profile", label: "Profile", icon: UserCircle },
  { id: "appearance", label: "Appearance", icon: Moon },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: Lock },
  { id: "ai", label: "AI Preferences", icon: Bot },
  { id: "shortcuts", label: "Keyboard Shortcuts", icon: Keyboard }
] as const;

type SettingsTab = (typeof tabs)[number]["id"];

export default function SettingsPage() {
  const { user, session } = useAuth();
  const theme = useAppStore((state) => state.theme);
  const setTheme = useAppStore((state) => state.setTheme);
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [desktopNotifications, setDesktopNotifications] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState(true);
  const [memoryContext, setMemoryContext] = useState(true);
  const shortcuts = useMemo(() => [
    ["Open command center", "Ctrl K"],
    ["Focus search", "/"],
    ["New project", "N P"],
    ["Open notifications", "N N"],
    ["Toggle navigation", "Ctrl B"]
  ], []);

  return (
    <div className="page-grid">
      <div className="mb-2">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-cyan-300">User settings</p>
        <h1 className="mt-2 text-2xl font-semibold text-white">Settings</h1>
        <p className="mt-2 text-sm text-slate-400">Manage profile, preferences, alerts, security posture, AI behavior, and shortcuts.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <ProductSurface>
          <div className="grid gap-1 p-3" role="tablist" aria-label="Settings sections">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex h-10 items-center gap-3 rounded-lg px-3 text-left text-sm transition ${activeTab === tab.id ? "bg-cyan-300/10 text-cyan-100 ring-1 ring-cyan-300/30" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </ProductSurface>

        <ProductSurface>
          {activeTab === "profile" ? (
            <>
              <SurfaceHeader title="Profile" eyebrow="Identity" />
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <label className="grid gap-1 text-sm text-slate-300">Display name
                  <input defaultValue={user?.name ?? "Platform Admin"} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-white outline-none focus:border-cyan-300" />
                </label>
                <label className="grid gap-1 text-sm text-slate-300">Email
                  <input defaultValue={user?.email ?? "admin@acme.example"} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-white outline-none focus:border-cyan-300" />
                </label>
                <label className="grid gap-1 text-sm text-slate-300">Role
                  <input readOnly value={user?.role ?? "Platform Administrator"} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-slate-300 outline-none" />
                </label>
                <label className="grid gap-1 text-sm text-slate-300">Workspace
                  <input readOnly value={session?.tenant.name ?? user?.organization ?? "Acme Enterprise"} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-slate-300 outline-none" />
                </label>
              </div>
            </>
          ) : null}

          {activeTab === "appearance" ? (
            <>
              <SurfaceHeader title="Appearance" eyebrow="Theme and density" />
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <button type="button" onClick={() => setTheme("dark")} aria-pressed={theme === "dark"} className={`flex items-center gap-3 rounded-lg border p-4 text-left ${theme === "dark" ? "border-cyan-300/50 bg-cyan-300/10 text-cyan-100" : "border-white/10 text-slate-300 hover:bg-white/10"}`}><Moon className="h-5 w-5" aria-hidden="true" /> Dark</button>
                <button type="button" onClick={() => setTheme("light")} aria-pressed={theme === "light"} className={`flex items-center gap-3 rounded-lg border p-4 text-left ${theme === "light" ? "border-cyan-300/50 bg-cyan-300/10 text-cyan-100" : "border-white/10 text-slate-300 hover:bg-white/10"}`}><Sun className="h-5 w-5" aria-hidden="true" /> Light</button>
                <label className="flex items-center justify-between rounded-lg border border-white/10 bg-black/20 p-4 text-sm text-slate-300 sm:col-span-2">Compact tables<input type="checkbox" className="h-4 w-4 rounded border-slate-700 bg-slate-900" /></label>
              </div>
            </>
          ) : null}

          {activeTab === "notifications" ? (
            <>
              <SurfaceHeader title="Notifications" eyebrow="Delivery preferences" />
              <div className="grid gap-3 p-5">
                <label className="flex items-center justify-between rounded-lg border border-white/10 bg-black/20 p-4 text-sm text-slate-300">Email summaries<input checked={emailNotifications} onChange={(event) => setEmailNotifications(event.target.checked)} type="checkbox" className="h-4 w-4 rounded border-slate-700 bg-slate-900" /></label>
                <label className="flex items-center justify-between rounded-lg border border-white/10 bg-black/20 p-4 text-sm text-slate-300">Desktop alerts<input checked={desktopNotifications} onChange={(event) => setDesktopNotifications(event.target.checked)} type="checkbox" className="h-4 w-4 rounded border-slate-700 bg-slate-900" /></label>
              </div>
            </>
          ) : null}

          {activeTab === "security" ? (
            <>
              <SurfaceHeader title="Security" eyebrow="Session and access" />
              <div className="grid gap-3 p-5">
                {["SSO enforced", "MFA verified", "Device posture checked", "Audit logging enabled"].map((item) => <div key={item} className="flex items-center gap-3 rounded-lg border border-white/10 bg-black/20 p-4 text-sm text-slate-300"><ShieldCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />{item}</div>)}
              </div>
            </>
          ) : null}

          {activeTab === "ai" ? (
            <>
              <SurfaceHeader title="AI Preferences" eyebrow="Copilot behavior" />
              <div className="grid gap-3 p-5">
                <label className="flex items-center justify-between rounded-lg border border-white/10 bg-black/20 p-4 text-sm text-slate-300">Show AI recommendations<input checked={aiSuggestions} onChange={(event) => setAiSuggestions(event.target.checked)} type="checkbox" className="h-4 w-4 rounded border-slate-700 bg-slate-900" /></label>
                <label className="flex items-center justify-between rounded-lg border border-white/10 bg-black/20 p-4 text-sm text-slate-300">Use approved memory context<input checked={memoryContext} onChange={(event) => setMemoryContext(event.target.checked)} type="checkbox" className="h-4 w-4 rounded border-slate-700 bg-slate-900" /></label>
              </div>
            </>
          ) : null}

          {activeTab === "shortcuts" ? (
            <>
              <SurfaceHeader title="Keyboard Shortcuts" eyebrow="Productivity" />
              <div className="p-5">
                <table className="w-full text-left text-sm" role="table">
                  <thead className="text-xs uppercase tracking-[0.16em] text-slate-500"><tr><th scope="col" className="py-3">Action</th><th scope="col" className="py-3">Shortcut</th></tr></thead>
                  <tbody className="divide-y divide-white/10">{shortcuts.map(([action, shortcut]) => <tr key={action}><td className="py-3 text-slate-300">{action}</td><td className="py-3"><kbd className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-xs text-slate-100">{shortcut}</kbd></td></tr>)}</tbody>
                </table>
              </div>
            </>
          ) : null}
        </ProductSurface>
      </div>
    </div>
  );
}
