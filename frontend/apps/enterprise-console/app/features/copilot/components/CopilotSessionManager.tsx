"use client";

import { useMemo, useState } from "react";
import { Check, MoreHorizontal, Pencil, Pin, PinOff, Plus, Search, Star, Trash2, X } from "lucide-react";
import { useCopilotStore } from "../store/copilot-store";
import type { CopilotMode, CopilotSession } from "../types";

function groupLabel(session: CopilotSession) {
  if (session.favorite) return "Favorites";
  const updated = new Date(session.updatedAt);
  const startToday = new Date();
  startToday.setHours(0, 0, 0, 0);
  const startYesterday = new Date(startToday);
  startYesterday.setDate(startYesterday.getDate() - 1);
  const startPrevious = new Date(startToday);
  startPrevious.setDate(startPrevious.getDate() - 7);
  if (updated >= startToday) return "Today";
  if (updated >= startYesterday) return "Yesterday";
  if (updated >= startPrevious) return "Previous 7 Days";
  return "Older";
}

export function CopilotSessionManager({ mode, onSelect }: { mode: CopilotMode; onSelect?: () => void }) {
  const sessions = useCopilotStore((state) => state.sessions);
  const activeSessionId = useCopilotStore((state) => state.activeSessionId);
  const setActiveSession = useCopilotStore((state) => state.setActiveSession);
  const createSession = useCopilotStore((state) => state.createSession);
  const updateSession = useCopilotStore((state) => state.updateSession);
  const deleteSession = useCopilotStore((state) => state.deleteSession);
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...sessions]
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .filter((session) => !needle || session.title.toLowerCase().includes(needle));
  }, [query, sessions]);

  const grouped = useMemo(() => {
    const groups: Record<string, CopilotSession[]> = { Favorites: [], Today: [], Yesterday: [], "Previous 7 Days": [], Older: [] };
    filtered.forEach((session) => groups[groupLabel(session)].push(session));
    return groups;
  }, [filtered]);

  function startRename(session: CopilotSession) {
    setEditingId(session.id);
    setDraftTitle(session.title);
  }

  function commitRename(sessionId: string) {
    const next = draftTitle.trim();
    if (next) updateSession(sessionId, { title: next });
    setEditingId(null);
  }

  return (
    <section className="rounded-lg border border-white/10 bg-zinc-950/70" aria-label="Conversation history">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <p className="text-sm font-semibold text-white">Conversation History</p>
        <button type="button" onClick={() => createSession(mode)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-200 hover:bg-white/10" aria-label="New AI session">
          <Plus className="h-4 w-4" />
        </button>
      </div>
      <label className="relative m-3 block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search conversations" className="h-10 w-full rounded-lg border border-white/10 bg-neutral-900 pl-9 pr-3 text-sm text-slate-100 outline-none focus:border-cyan-300" aria-label="Search conversations" />
      </label>
      <div className="max-h-[620px] space-y-4 overflow-y-auto p-3 pt-0">
        {Object.entries(grouped).map(([label, items]) =>
          items.length ? (
            <div key={label}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">{label}</p>
              <div className="space-y-2">
                {items.map((session) => (
                  <div key={session.id} className={`rounded-lg border ${session.id === activeSessionId ? "border-cyan-300/40 bg-cyan-300/10" : "border-white/10 bg-neutral-900"}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSession(session.id);
                        onSelect?.();
                      }}
                      aria-current={session.id === activeSessionId ? "true" : undefined}
                      className="flex w-full items-start gap-2 p-3 text-left text-sm text-slate-300"
                    >
                      {session.pinned ? <Pin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" /> : <MoreHorizontal className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-600" />}
                      <span className="min-w-0 flex-1">
                        {editingId === session.id ? (
                          <input value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} onKeyDown={(event) => event.key === "Enter" && commitRename(session.id)} className="h-8 w-full rounded-lg border border-cyan-300/40 bg-zinc-950 px-2 text-sm text-white" aria-label="Rename conversation" autoFocus />
                        ) : (
                          <span className="block truncate font-medium text-white">{session.title}</span>
                        )}
                        <span className="mt-1 block text-xs text-slate-500">{session.shared ? "Shared" : "Private"} / {session.participants.length} participants</span>
                      </span>
                    </button>
                    <div className="flex items-center gap-1 border-t border-white/10 px-2 py-1">
                      {editingId === session.id ? (
                        <>
                          <button type="button" onClick={() => commitRename(session.id)} className="rounded-lg p-1.5 text-emerald-300 hover:bg-white/10" aria-label="Save conversation name"><Check className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => setEditingId(null)} className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10" aria-label="Cancel rename"><X className="h-3.5 w-3.5" /></button>
                        </>
                      ) : (
                        <>
                          <button type="button" onClick={() => updateSession(session.id, { pinned: !session.pinned })} className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10" aria-label={session.pinned ? "Unpin conversation" : "Pin conversation"}>{session.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}</button>
                          <button type="button" onClick={() => updateSession(session.id, { favorite: !session.favorite })} className={`rounded-lg p-1.5 hover:bg-white/10 ${session.favorite ? "text-amber-300" : "text-slate-300"}`} aria-label={session.favorite ? "Remove favorite" : "Favorite conversation"}><Star className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => startRename(session)} className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10" aria-label="Rename conversation"><Pencil className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => deleteSession(session.id)} className="ml-auto rounded-lg p-1.5 text-rose-300 hover:bg-rose-500/10" aria-label="Delete conversation"><Trash2 className="h-3.5 w-3.5" /></button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null
        )}
      </div>
    </section>
  );
}
