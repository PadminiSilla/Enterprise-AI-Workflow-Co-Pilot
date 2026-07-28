"use client";

import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { ExecutionInspector } from "../../../components/observability/ExecutionInspector";
import { ExecutionTimeline } from "../../../components/observability/ExecutionTimeline";
import { ObservabilityHeader } from "../../../components/observability/ObservabilityHeader";
import { ReplayController } from "../../../components/observability/ReplayController";
import { WorkflowGraphViewer } from "../../../components/observability/WorkflowGraphViewer";
import { useExecution } from "../../../hooks/useObservability";

export default function ExecutionDetailPage() {
  const params = useParams<{ id: string }>();
  const { data: execution, isLoading, isError } = useExecution(params.id);

  if (isLoading) {
    return (
      <div className="flex min-h-[420px] items-center justify-center rounded-lg border border-white/10 bg-slate-950/90 text-sky-300">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (isError || !execution) {
    return <div className="rounded-lg border border-rose-400/20 bg-rose-400/10 p-5 text-rose-100">Execution could not be loaded.</div>;
  }

  return (
    <div className="page-grid">
      <ObservabilityHeader title={execution.workflowName} description={`Execution ${execution.id} with correlation ID ${execution.correlationId}.`} />
      <ExecutionInspector execution={execution} />
      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <WorkflowGraphViewer graph={execution.graph} />
        <ExecutionTimeline steps={execution.steps} />
      </div>
      <ReplayController eventCount={execution.logs.length + execution.steps.length} />
    </div>
  );
}
