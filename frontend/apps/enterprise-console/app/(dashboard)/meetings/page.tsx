"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Clock3 } from "lucide-react";
import { Card } from "../../components/ui/card";
import { SectionHeader } from "../../components/SectionHeader";
import { getMeetingsData } from "../../lib/api";

export default function MeetingsPage() {
  const { data } = useQuery({ queryKey: ["meetings"], queryFn: getMeetingsData, staleTime: 10000 });
  const meetings = data ?? [];

  return (
    <div className="page-grid">
      <Card>
        <SectionHeader title="Meeting intelligence" description="Review upcoming meetings and agenda readiness." />
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {meetings.map((meeting) => (
            <div key={meeting.id} className="rounded-3xl border border-white/10 bg-slate-950/90 p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm uppercase tracking-[0.3em] text-sky-400">{meeting.date}</p>
                  <h3 className="mt-2 text-xl font-semibold text-white">{meeting.title}</h3>
                </div>
                <div className="rounded-3xl bg-slate-900/70 px-3 py-2 text-xs uppercase tracking-[0.3em] text-slate-300">{meeting.status}</div>
              </div>
              <div className="mt-6 flex items-center gap-3 text-sm text-slate-400">
                <CalendarDays className="h-4 w-4" />
                <span>{meeting.owner}</span>
              </div>
              <div className="mt-4 flex items-center gap-3 text-sm text-slate-400">
                <Clock3 className="h-4 w-4" />
                <span>Room assigned automatically</span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
