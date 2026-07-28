import type { ExecuteRequest, ResumeRequest } from "../schemas/runtimeSchemas";
import type { WorkflowExecution, WorkflowStep } from "../types/workflow";
import { RuntimeError } from "../utils/errors";

const DEFAULT_TENANT_EXECUTION_QUOTA = 100;
const DEFAULT_COST_CEILING = 100;
const dangerousCapabilities = new Set(["secrets:read", "tenant:administer", "rbac:manage"]);

export class RuntimeGovernance {
  private readonly tenantExecutionCounts = new Map<string, number>();

  authorizeStart(request: ExecuteRequest) {
    this.requireTenant(request.tenantId);
    this.enforceCostCeiling(request);
    this.enforceExecutionQuota(request);
    this.enforceAgentCapabilities(request.workflow.steps, request.governance?.allowedAgentCapabilities ?? []);
  }

  authorizeResume(execution: WorkflowExecution, tenantId: string, request: ResumeRequest) {
    this.assertExecutionTenant(execution, tenantId);
    const waitingStep = request.stepId ? execution.workflow.steps.find((step) => step.id === request.stepId) : undefined;
    if (waitingStep && ["approval", "human-review"].includes(waitingStep.type) && request.signal === "approved") {
      const approverRole = String(request.payload.approverRole ?? "");
      if (!["Owner", "Admin", "Manager"].includes(approverRole)) {
        throw new RuntimeError("Approval requires Owner, Admin, or Manager approver role.", "APPROVAL_FORBIDDEN", 403, {
          executionId: execution.executionId,
          stepId: request.stepId
        });
      }
    }
  }

  authorizeRead(execution: WorkflowExecution, tenantId: string) {
    this.assertExecutionTenant(execution, tenantId);
  }

  authorizeCancel(execution: WorkflowExecution, tenantId: string) {
    this.assertExecutionTenant(execution, tenantId);
  }

  recordStart(tenantId: string) {
    this.tenantExecutionCounts.set(tenantId, (this.tenantExecutionCounts.get(tenantId) ?? 0) + 1);
  }

  recordEnd(tenantId: string) {
    this.tenantExecutionCounts.set(tenantId, Math.max(0, (this.tenantExecutionCounts.get(tenantId) ?? 1) - 1));
  }

  private requireTenant(tenantId: string) {
    if (!tenantId) throw new RuntimeError("tenantId is required for workflow execution.", "MISSING_TENANT", 400);
  }

  private enforceCostCeiling(request: ExecuteRequest) {
    const ceiling = request.governance?.costCeiling ?? DEFAULT_COST_CEILING;
    const estimated = Number(request.workflow.metadata?.estimatedCost ?? request.input.estimatedCost ?? 0);
    if (estimated > ceiling) {
      throw new RuntimeError("Workflow estimated cost exceeds tenant ceiling.", "COST_CEILING_EXCEEDED", 402, {
        tenantId: request.tenantId,
        estimated,
        ceiling
      });
    }
  }

  private enforceExecutionQuota(request: ExecuteRequest) {
    const quota = request.governance?.executionQuota ?? DEFAULT_TENANT_EXECUTION_QUOTA;
    const current = this.tenantExecutionCounts.get(request.tenantId) ?? 0;
    if (current >= quota) {
      throw new RuntimeError("Tenant execution quota exceeded.", "EXECUTION_QUOTA_EXCEEDED", 429, {
        tenantId: request.tenantId,
        quota
      });
    }
  }

  private enforceAgentCapabilities(steps: WorkflowStep[], allowedCapabilities: string[]) {
    const allowed = new Set(allowedCapabilities);
    for (const step of steps.filter((candidate) => candidate.type === "agent" || candidate.type === "ai-task")) {
      const requested = Array.isArray(step.config.capabilities) ? step.config.capabilities.map(String) : [];
      const blocked = requested.filter((capability) => dangerousCapabilities.has(capability) || (allowed.size > 0 && !allowed.has(capability)));
      if (blocked.length > 0) {
        throw new RuntimeError("Agent step requests disallowed capabilities.", "AGENT_CAPABILITY_FORBIDDEN", 403, {
          stepId: step.id,
          blocked
        });
      }
    }
  }

  private assertExecutionTenant(execution: WorkflowExecution, tenantId: string) {
    this.requireTenant(tenantId);
    if (execution.context.tenantId !== tenantId) {
      throw new RuntimeError("Execution tenant does not match request tenant.", "TENANT_MISMATCH", 403, {
        executionId: execution.executionId,
        tenantId
      });
    }
  }
}
