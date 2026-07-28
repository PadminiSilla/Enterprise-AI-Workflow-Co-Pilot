import { describe, expect, it } from "vitest";
import { RuntimeGovernance } from "../governance/RuntimeGovernance";
import type { ExecuteRequest } from "../schemas/runtimeSchemas";

const workflow = {
  workflowId: "wf-governance",
  name: "Governance",
  version: "1.0.0",
  metadata: { estimatedCost: 5 },
  steps: [
    {
      id: "agent",
      name: "Agent",
      type: "agent" as const,
      dependencies: [],
      next: [],
      config: { capabilities: ["agent:invoke"] },
      metadata: {},
      retryPolicy: { maxAttempts: 1, backoffMs: 0, strategy: "fixed" as const, retryableErrors: ["Error"] },
      timeout: { timeoutMs: 1000 },
      rollback: { enabled: true, strategy: "checkpoint" as const }
    }
  ],
  execution: { entrypoints: ["agent"], ordering: ["agent"] }
};

function request(patch: Partial<ExecuteRequest> = {}): ExecuteRequest {
  return {
    workflow,
    input: {},
    tenantId: "tenant-a",
    mode: "inline",
    governance: { costCeiling: 10, executionQuota: 1, allowedAgentCapabilities: ["agent:invoke"] },
    ...patch
  };
}

describe("RuntimeGovernance", () => {
  it("rejects missing tenant, cost overage, quota abuse, and restricted capabilities", () => {
    const governance = new RuntimeGovernance();
    expect(() => governance.authorizeStart(request({ tenantId: "" }))).toThrow("tenantId is required");
    expect(() => governance.authorizeStart(request({ workflow: { ...workflow, metadata: { estimatedCost: 20 } } }))).toThrow("cost");

    governance.recordStart("tenant-a");
    expect(() => governance.authorizeStart(request())).toThrow("quota");

    expect(() =>
      new RuntimeGovernance().authorizeStart(
        request({
          governance: { costCeiling: 10, executionQuota: 1, allowedAgentCapabilities: [] },
          workflow: { ...workflow, steps: [{ ...workflow.steps[0], config: { capabilities: ["secrets:read"] } }] }
        })
      )
    ).toThrow("capabilities");
  });
});
