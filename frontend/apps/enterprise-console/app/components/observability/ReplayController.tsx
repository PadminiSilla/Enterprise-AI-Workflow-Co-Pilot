"use client";

import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";
import { useEffect } from "react";
import { useObservabilityStore } from "../../store/observability-store";

export function ReplayController({ eventCount }: { eventCount: number }) {
  const replay = useObservabilityStore((state) => state.replay);
  const setReplay = useObservabilityStore((state) => state.setReplay);

  useEffect(() => {
    if (!replay.isPlaying || eventCount <= 1) return;
    const interval = window.setInterval(() => {
      const nextCursor = replay.cursor >= eventCount - 1 ? 0 : replay.cursor + 1;
      setReplay({ cursor: nextCursor });
    }, 1200 / replay.speed);
    return () => window.clearInterval(interval);
  }, [eventCount, replay.cursor, replay.isPlaying, replay.speed, setReplay]);

  return (
    <div className="rounded-lg border border-white/10 bg-slate-950/90 p-4">
      <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-400">Event replay</h2>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" aria-label="Reset replay" onClick={() => setReplay({ cursor: 0, isPlaying: false })} className="rounded-lg border border-white/10 bg-slate-900 p-2 text-slate-200 hover:bg-slate-800">
          <RotateCcw className="h-4 w-4" />
        </button>
        <button type="button" aria-label="Previous event" onClick={() => setReplay({ cursor: Math.max(0, replay.cursor - 1) })} className="rounded-lg border border-white/10 bg-slate-900 p-2 text-slate-200 hover:bg-slate-800">
          <SkipBack className="h-4 w-4" />
        </button>
        <button type="button" aria-label={replay.isPlaying ? "Pause replay" : "Play replay"} onClick={() => setReplay({ isPlaying: !replay.isPlaying })} className="rounded-lg border border-sky-400/40 bg-sky-400/10 p-2 text-sky-200 hover:bg-sky-400/20">
          {replay.isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
        <button type="button" aria-label="Next event" onClick={() => setReplay({ cursor: Math.min(eventCount - 1, replay.cursor + 1) })} className="rounded-lg border border-white/10 bg-slate-900 p-2 text-slate-200 hover:bg-slate-800">
          <SkipForward className="h-4 w-4" />
        </button>
        <select value={replay.speed} onChange={(event) => setReplay({ speed: Number(event.target.value) as 0.5 | 1 | 2 | 4 })} className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-slate-100">
          <option value={0.5}>0.5x</option>
          <option value={1}>1x</option>
          <option value={2}>2x</option>
          <option value={4}>4x</option>
        </select>
        <span className="ml-auto text-sm text-slate-400">
          {Math.min(replay.cursor + 1, eventCount)} / {eventCount}
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={Math.max(0, eventCount - 1)}
        value={replay.cursor}
        onChange={(event) => setReplay({ cursor: Number(event.target.value) })}
        className="mt-4 w-full"
      />
    </div>
  );
}
