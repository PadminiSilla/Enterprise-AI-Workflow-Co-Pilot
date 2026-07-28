import type { CopilotStreamRequest } from "../types";

const apiBase = process.env.NEXT_PUBLIC_API_GATEWAY_URL ?? "";

function token() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("accessToken");
}

function tenantId() {
  if (typeof window === "undefined") return "tenant-acme";
  return window.localStorage.getItem("activeTenantId") ?? "tenant-acme";
}

function fallbackResponse(request: CopilotStreamRequest) {
  const recommendation = request.context.recommendations[0];
  const memory = request.context.memories[0];
  const agent = request.context.activeAgents[0];
  return [
    `### ${request.mode === "debug" ? "Execution diagnosis" : "Copilot recommendation"}\n\n`,
    `I reviewed tenant **${request.context.tenantName}** with RBAC profile \`${request.context.rbacProfile}\`.\n\n`,
    `- Workflow context: \`${request.context.workflowId}\`\n`,
    `- Strongest memory: **${memory?.title ?? "No memory match"}**\n`,
    `- Primary agent: **${agent?.name ?? "No active agent"}**\n`,
    recommendation ? `- Optimization: **${recommendation.title}**\n\n` : "\n",
    "## Recommended sequence\n\n",
    "1. Validate the current workflow state and policy constraints.\n",
    "2. Review memory-backed precedent before runtime changes.\n",
    "3. Prepare a safe operator-approved next action.\n\n",
    "| Area | Signal | Action |\n",
    "| --- | --- | --- |\n",
    `| Workflow | ${request.context.workflowId} | Review orchestration health |\n`,
    `| Memory | ${memory?.title ?? "No memory match"} | Reuse prior guidance |\n`,
    `| Agent | ${agent?.name ?? "No active agent"} | Coordinate next step |\n\n`,
    "```ts\n",
    "type NextAction = 'generate-workflow' | 'diagnose-failure' | 'optimize-route';\n",
    "const nextAction: NextAction = 'optimize-route';\n",
    "```\n\n",
    "Reference: [Enterprise runbook](https://example.com/runbook)\n\n",
    "Recommended next step: create a replay-aware workflow draft, then run planning optimization before publishing to the runtime engine."
  ];
}

export async function* streamCopilotResponse(request: CopilotStreamRequest): AsyncGenerator<string> {
  if (apiBase) {
    try {
      const response = await fetch(`${apiBase}/api/v1/copilot/stream`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-tenant-id": tenantId(),
          ...(token() ? { authorization: `Bearer ${token()}` } : {})
        },
        body: JSON.stringify(request)
      });

      if (!response.ok || !response.body) throw new Error("Copilot stream unavailable");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        yield decoder.decode(value, { stream: true });
      }
      return;
    } catch {
      // Fall through to local deterministic stream for development.
    }
  }

  for (const chunk of fallbackResponse(request)) {
    await new Promise((resolve) => setTimeout(resolve, 80));
    yield chunk;
  }
}

export async function semanticCopilotSearch(query: string, request: Pick<CopilotStreamRequest, "context">) {
  const normalized = query.trim().toLowerCase();
  return request.context.memories
    .filter((memory) => [memory.title, memory.summary, memory.entities.join(" ")].join(" ").toLowerCase().includes(normalized))
    .sort((a, b) => b.semanticScore - a.semanticScore);
}
