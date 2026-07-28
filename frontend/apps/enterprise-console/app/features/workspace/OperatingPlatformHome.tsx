"use client";

import { EnterpriseWorkspace } from "./EnterpriseWorkspace";
import { VisualWorkflowBuilder } from "../workflow-builder/VisualWorkflowBuilder";
import { CopilotWorkspace } from "../copilot/CopilotWorkspace";
import { MemorySearch } from "../memory/MemorySearch";
import { WorkflowMarketplace } from "../marketplace/WorkflowMarketplace";
import { GovernanceDashboard } from "../governance/GovernanceDashboard";
import { ApprovalCenter } from "../approvals/ApprovalCenter";
import { AgentManagementConsole } from "../agents/AgentManagementConsole";
import { CollaborationPanel } from "../collaboration/CollaborationPanel";
import { usePlatformSnapshot } from "../../hooks/usePlatformQueries";
import { EmptyState } from "../../components/platform/PlatformPrimitives";

export function OperatingPlatformHome() {
  const { data, isLoading } = usePlatformSnapshot();

  if (isLoading || !data) {
    return <EmptyState title="Loading operating platform" detail="Preparing workflow, agent, governance, memory, and observability context." />;
  }

  return (
    <div className="space-y-4">
      <EnterpriseWorkspace snapshot={data} />
      <div className="grid gap-4 2xl:grid-cols-[1fr_360px]">
        <VisualWorkflowBuilder snapshot={data} />
        <CollaborationPanel />
      </div>
      <CopilotWorkspace snapshot={data} />
      <MemorySearch snapshot={data} />
      <WorkflowMarketplace snapshot={data} />
      <GovernanceDashboard snapshot={data} />
      <ApprovalCenter snapshot={data} />
      <AgentManagementConsole snapshot={data} />
    </div>
  );
}
