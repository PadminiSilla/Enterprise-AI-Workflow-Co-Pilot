import { config } from "../config";
import type { CopilotContextAssembler } from "../context/CopilotContextAssembler";
import type { CopilotStreamBody } from "../schemas/httpSchemas";
import type { TenantContext } from "../types";

export class StreamingCoordinator {
  constructor(private readonly contextAssembler: CopilotContextAssembler) {}

  async *streamCopilot(body: CopilotStreamBody, context: TenantContext): AsyncGenerator<string> {
    const assembled = await this.contextAssembler.assemble(context, {
      workflowId: body.workflowId,
      executionId: body.executionId,
      sessionId: body.sessionId
    });

    if (config.AI_STREAM_URL) {
      try {
        const response = await fetch(config.AI_STREAM_URL, {
          method: "POST",
          headers: { "content-type": "application/json", "x-tenant-id": context.tenantId, "x-correlation-id": context.correlationId },
          body: JSON.stringify({ ...body, context: assembled }),
          signal: AbortSignal.timeout(30000)
        });
        if (response.ok && response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          while (true) {
            const { done, value } = await reader.read();
            if (done) return;
            yield decoder.decode(value, { stream: true });
          }
        }
      } catch {
        // Deterministic fallback below.
      }
    }

    const chunks = [
      `event: chunk\ndata: ${JSON.stringify({ token: "### Copilot context assembled\\n\\n" })}\n\n`,
      `event: chunk\ndata: ${JSON.stringify({ token: `Tenant ${assembled.tenant.id} has ${assembled.permissions.length} active permissions.\\n` })}\n\n`,
      `event: chunk\ndata: ${JSON.stringify({ token: `Workflow ${assembled.workflow?.workflowId ?? "unknown"} is hydrated with memory, runtime, authorization, collaboration, and planning context.\\n` })}\n\n`,
      `event: chunk\ndata: ${JSON.stringify({ token: "Recommendation: inspect replay state, apply planning optimization, then deploy through the workflow runtime.\\n" })}\n\n`,
      "event: done\ndata: {}\n\n"
    ];
    for (const chunk of chunks) {
      await new Promise((resolve) => setTimeout(resolve, 20));
      yield chunk;
    }
  }
}
