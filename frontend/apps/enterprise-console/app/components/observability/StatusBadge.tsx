import { clsx } from "clsx";
import type { ExecutionStatus, WorkflowNodeStatus } from "../../types/observability";

const tones: Record<ExecutionStatus | WorkflowNodeStatus, string> = {
  queued: "border-slate-500/40 bg-slate-500/10 text-slate-200",
  running: "border-sky-400/40 bg-sky-400/10 text-sky-200",
  succeeded: "border-emerald-400/40 bg-emerald-400/10 text-emerald-200",
  failed: "border-rose-400/40 bg-rose-400/10 text-rose-200",
  retrying: "border-amber-400/40 bg-amber-400/10 text-amber-200",
  cancelled: "border-zinc-400/40 bg-zinc-400/10 text-zinc-200",
  blocked: "border-fuchsia-400/40 bg-fuchsia-400/10 text-fuchsia-200",
  idle: "border-slate-400/40 bg-slate-400/10 text-slate-300"
};

export function StatusBadge({ status, className }: { status: ExecutionStatus | WorkflowNodeStatus; className?: string }) {
  return <span className={clsx("inline-flex items-center rounded-md border px-2 py-1 text-xs font-semibold capitalize", tones[status], className)}>{status}</span>;
}
