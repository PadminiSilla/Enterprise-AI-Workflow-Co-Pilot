import { describe, expect, it } from "vitest";
import { createAgentMessage } from "@enterprise-copilot/agents";

describe("orchestration agent contracts", () => {
  it("creates tenant-scoped agent messages", () => {
    const message = createAgentMessage({
      tenantId: "tenant-demo",
      to: "planning-agent",
      content: "Plan a project"
    });
    expect(message.to).toBe("planning-agent");
    expect(message.tenantId).toBe("tenant-demo");
  });
});
