"use client";

import { Search } from "lucide-react";

export function SemanticSearchBar({ value, onChange, placeholder = "Search semantic memory, traces, policies, executions" }: { value: string; onChange: (value: string) => void; placeholder?: string }) {
  return (
    <div className="flex h-11 items-center gap-3 rounded-lg border border-white/10 bg-zinc-950 px-3">
      <Search className="h-4 w-4 text-slate-400" />
      <input value={value} onChange={(event) => onChange(event.target.value)} className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none" placeholder={placeholder} />
    </div>
  );
}
