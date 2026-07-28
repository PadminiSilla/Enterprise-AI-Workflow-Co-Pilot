import { describe, expect, it } from "vitest";
import { MultiAgentWorkspace, createAgentMessage } from "../workflowEngine";

describe("multi-agent workspace", () => {
  it("routes research goals to research agent", async () => {
    const workspace = new MultiAgentWorkspace();
    const message = createAgentMessage({
      tenantId: "tenant-demo",
      to: "orchestrator-agent",
      content: "Research the market and summarize risks"
    });
    const outputs = await workspace.executeMessage(message);
    expect(outputs[0]).toContain("research-agent");
    expect(workspace.getLogs(message.workflowRunId).length).toBeGreaterThan(1);
  });
});
