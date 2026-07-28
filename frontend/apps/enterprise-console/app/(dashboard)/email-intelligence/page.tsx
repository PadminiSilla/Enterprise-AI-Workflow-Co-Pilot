"use client";

import { Sparkles } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "../../components/ui/card";
import { SectionHeader } from "../../components/SectionHeader";
import { getEmailIntelligenceData } from "../../lib/api";

export default function EmailIntelligencePage() {
  const { data } = useQuery({ queryKey: ["email-intelligence"], queryFn: getEmailIntelligenceData, staleTime: 10000 });
  const emails = data ?? [];

  return (
    <div className="page-grid">
      <Card>
        <SectionHeader title="Email intelligence" description="Monitor sentiment, drafts and automated responses." action={<span className="rounded-full bg-sky-500/10 px-3 py-2 text-xs uppercase tracking-[0.3em] text-sky-300">Live</span>} />
        <div className="mt-8 space-y-4">
          {emails.map((item) => (
            <div key={item.id} className="rounded-3xl border border-white/10 bg-slate-950/90 p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-white">{item.subject}</h3>
                  <p className="mt-2 text-sm text-slate-400">From {item.sender}</p>
                </div>
                <div className="inline-flex items-center gap-2 rounded-full bg-slate-900/80 px-3 py-2 text-xs uppercase tracking-[0.3em] text-slate-300">
                  <Sparkles className="h-4 w-4" />
                  {item.status}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
