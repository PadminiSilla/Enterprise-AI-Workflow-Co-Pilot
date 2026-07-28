import type { FastifyInstance } from "fastify";
import { MarketplaceAggregator } from "../aggregation/MarketplaceAggregator";
import { TraceAssembler } from "../aggregation/TraceAssembler";
import { WorkspaceAggregator } from "../aggregation/WorkspaceAggregator";
import { TenantWorkspaceResolver } from "../context/TenantWorkspaceResolver";
import { CopilotContextAssembler } from "../context/CopilotContextAssembler";
import { WorkflowHydrator } from "../hydration/WorkflowHydrator";
import { copilotContextQuerySchema, copilotStreamBodySchema, idParamSchema } from "../schemas/httpSchemas";
import { StreamingCoordinator } from "../streaming/StreamingCoordinator";
import { metrics } from "../plugins/metrics";

export class OrchestrationController {
  private readonly resolver = new TenantWorkspaceResolver();

  constructor(
    private readonly workspaceAggregator: WorkspaceAggregator,
    private readonly workflowHydrator: WorkflowHydrator,
    private readonly traceAssembler: TraceAssembler,
    private readonly copilotContextAssembler: CopilotContextAssembler,
    private readonly marketplaceAggregator: MarketplaceAggregator,
    private readonly streamingCoordinator: StreamingCoordinator
  ) {}

  register(app: FastifyInstance) {
    app.get("/workspace/overview", {
      schema: {
        tags: ["workspace"],
        summary: "Aggregate tenant workspace overview"
      }
    }, async (request) => {
      const result = await this.workspaceAggregator.overview(this.resolver.fromRequest(request));
      metrics.aggregationTotal.inc({ type: "workspace", status: "success" });
      return result;
    });

    app.get("/workflow/:id/full-context", {
      schema: {
        tags: ["workflow"],
        summary: "Hydrate workflow with runtime, memory, auth, planning, and collaboration context"
      }
    }, async (request) => {
      const params = idParamSchema.parse(request.params);
      const result = await this.workflowHydrator.hydrate(params.id, this.resolver.fromRequest(request));
      metrics.aggregationTotal.inc({ type: "workflow", status: "success" });
      return result;
    });

    app.get("/execution/:id/full-trace", {
      schema: {
        tags: ["execution"],
        summary: "Assemble execution trace, events, spans, reasoning, and replay suggestions"
      }
    }, async (request) => {
      const params = idParamSchema.parse(request.params);
      const result = await this.traceAssembler.fullTrace(params.id, this.resolver.fromRequest(request));
      metrics.aggregationTotal.inc({ type: "execution", status: "success" });
      return result;
    });

    app.get("/copilot/context", {
      schema: {
        tags: ["copilot"],
        summary: "Assemble AI copilot context"
      }
    }, async (request) => {
      const query = copilotContextQuerySchema.parse(request.query);
      const result = await this.copilotContextAssembler.assemble(this.resolver.fromRequest(request), query);
      metrics.aggregationTotal.inc({ type: "copilot-context", status: "success" });
      return result;
    });

    app.get("/marketplace/featured", {
      schema: {
        tags: ["marketplace"],
        summary: "Aggregate featured marketplace workflows, agents, collections, and recommendations"
      }
    }, async (request) => {
      const result = await this.marketplaceAggregator.featured(this.resolver.fromRequest(request));
      metrics.aggregationTotal.inc({ type: "marketplace", status: "success" });
      return result;
    });

    app.post("/stream/copilot", {
      schema: {
        tags: ["copilot"],
        summary: "Stream AI copilot response through the BFF"
      }
    }, async (request, reply) => {
      const body = copilotStreamBodySchema.parse(request.body);
      reply.raw.writeHead(200, {
        "content-type": "text/event-stream; charset=utf-8",
        "cache-control": "no-cache, no-transform",
        connection: "keep-alive"
      });
      for await (const chunk of this.streamingCoordinator.streamCopilot(body, this.resolver.fromRequest(request))) {
        metrics.streamChunks.inc({ mode: body.mode });
        reply.raw.write(chunk);
      }
      reply.raw.end();
    });
  }
}
