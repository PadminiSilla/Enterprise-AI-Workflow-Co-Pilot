"use client";

import { type KeyboardEvent as ReactKeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ActivitySquare, Bot, BrainCircuit, CreditCard, GitBranch, PackagePlus, Search, Sparkles, UserPlus } from "lucide-react";
import { buildPageCommandEntries, filterNavigation, navigationSections, type CommandCenterEntry } from "../lib/navigation";
import { useAuth } from "./AuthProvider";

const staticEntries: CommandCenterEntry[] = [
  { id: "command-ask-ai", title: "Ask AI about this page", subtitle: "Open Copilot with current page context", href: "/copilot", group: "Commands", icon: BrainCircuit, keywords: ["assist", "question"] },
  { id: "command-create-workflow", title: "Create workflow", subtitle: "Start from Copilot or Workflow Studio", href: "/copilot/workflows", group: "Commands", icon: GitBranch, keywords: ["generate", "studio"] },
  { id: "command-launch-agent", title: "Launch agent", subtitle: "Open the agent registry", href: "/agents", group: "Commands", icon: Bot, keywords: ["run", "agent"] },
  { id: "command-search-memory", title: "Search memory", subtitle: "Find semantic platform context", href: "/memory", group: "Commands", icon: Search, keywords: ["context"] },
  { id: "command-investigate-incident", title: "Investigate incident", subtitle: "Review failed executions and runtime health", href: "/executions", group: "Commands", icon: ActivitySquare, keywords: ["failure", "runtime"] },
  { id: "command-publish-asset", title: "Publish asset", subtitle: "Submit a governed reusable asset", href: "/marketplace/publish", group: "Commands", icon: PackagePlus, keywords: ["marketplace"] },
  { id: "command-invite-teammate", title: "Invite teammate", subtitle: "Open team administration", href: "/workspace/teams", group: "Commands", icon: UserPlus, keywords: ["members"] },
  { id: "command-billing", title: "Open billing controls", subtitle: "Review usage and spend controls", href: "/billing", group: "Commands", icon: CreditCard, keywords: ["cost"] },
  { id: "workflow-incident", title: "Incident Response Automation", subtitle: "Workflow template / staging project", href: "/marketplace/templates/tpl-incident", group: "Workflows", icon: GitBranch, keywords: ["template"] },
  { id: "workflow-vendor", title: "Vendor Risk Review", subtitle: "Governance workflow asset", href: "/marketplace/templates/tpl-vendor", group: "Workflows", icon: GitBranch, keywords: ["governance"] },
  { id: "agent-router", title: "Routing Strategist", subtitle: "Agent / planning and routing", href: "/agents", group: "Agents", icon: Bot, keywords: ["routing"] },
  { id: "agent-compliance", title: "Compliance Reviewer", subtitle: "Agent / approvals and policy review", href: "/agents/live", group: "Agents", icon: Bot, keywords: ["policy"] },
  { id: "project-preview", title: "Preview Environments", subtitle: "Project workspace", href: "/workspace/projects", group: "Projects", icon: Sparkles, keywords: ["workspace"] },
  { id: "asset-my-assets", title: "My governed assets", subtitle: "Installed and published marketplace assets", href: "/marketplace/my-assets", group: "Assets", icon: PackagePlus, keywords: ["owned"] }
];

const groupOrder: CommandCenterEntry["group"][] = ["Commands", "Pages", "Workflows", "Agents", "Assets", "Projects", "Settings"];

export default function CommandCenter() {
  const router = useRouter();
  const { user } = useAuth();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");

  const commands = useMemo(() => {
    const sections = filterNavigation(navigationSections, user?.roles);
    return [...staticEntries, ...buildPageCommandEntries(sections)];
  }, [user?.roles]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      triggerRef.current?.focus();
    };
  }, [open]);

  const groupedResults = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const results = normalized
      ? commands.filter((command) => [command.title, command.subtitle, command.group, command.href, ...(command.keywords ?? [])].join(" ").toLowerCase().includes(normalized))
      : commands;
    return groupOrder
      .map((group) => ({ group, items: results.filter((item) => item.group === group) }))
      .filter((group) => group.items.length);
  }, [commands, query]);

  function run(command: CommandCenterEntry) {
    setOpen(false);
    setQuery("");
    router.push(command.href);
  }

  function trapFocus(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return;
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const overlay = open ? (
    <div className="fixed inset-0 z-[1000] flex items-start justify-center overflow-y-auto p-4 sm:p-6" role="presentation" data-testid="command-center-overlay">
      <button type="button" aria-label="Close Command Center" className="absolute inset-0 cursor-default bg-slate-950/90 backdrop-blur-xl" data-testid="command-center-backdrop" onClick={() => setOpen(false)} />
      <div
        ref={dialogRef}
        className="relative z-10 mt-4 w-full max-w-3xl overflow-hidden rounded-xl border border-cyan-200/25 bg-slate-950 shadow-2xl shadow-black/80 ring-1 ring-white/10 sm:mt-16"
        role="dialog"
        aria-modal="true"
        aria-labelledby="command-center-title"
        onKeyDown={trapFocus}
      >
        <div className="flex items-center gap-3 border-b border-white/10 bg-slate-900/80 px-4 py-3">
          <Search className="h-5 w-5 text-cyan-200" />
          <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search pages, commands, agents, workflows" className="h-11 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500" aria-labelledby="command-center-title" />
        </div>
        <h2 id="command-center-title" className="sr-only">
          Command Center
        </h2>
        <div className="max-h-[min(560px,calc(100vh-9rem))] overflow-y-auto bg-slate-950 p-2">
          {groupedResults.length ? (
            groupedResults.map(({ group, items }) => (
              <section key={group} aria-label={group} className="py-1">
                <p className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">{group}</p>
                {items.map((command) => {
                  const Icon = command.icon;
                  return (
                    <button key={command.id} type="button" onClick={() => run(command)} className="grid w-full grid-cols-[40px_minmax(0,1fr)] items-center gap-3 rounded-lg px-3 py-3 text-left transition hover:bg-cyan-300/10 focus-visible:bg-cyan-300/10 sm:grid-cols-[40px_minmax(0,1fr)_110px]">
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-cyan-100">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-white">{command.title}</span>
                        <span className="block text-sm text-slate-400">{command.subtitle}</span>
                      </span>
                      <span className="hidden text-right text-xs uppercase tracking-[0.14em] text-slate-500 sm:block">{group}</span>
                    </button>
                  );
                })}
              </section>
            ))
          ) : (
            <div className="p-8 text-center text-sm text-slate-400">No matching platform objects found.</div>
          )}
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      <button ref={triggerRef} type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2.5 text-sm text-slate-200 transition hover:bg-white/10">
        <Search className="h-4 w-4" />
        <span className="hidden sm:inline">Command Center</span>
        <span className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-slate-400">Ctrl K</span>
      </button>
      {mounted ? createPortal(overlay, document.body) : null}
    </>
  );
}
