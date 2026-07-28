import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { HeartbeatManager } from "../health/HeartbeatManager";
import { metrics } from "../plugins/metrics";
import { AgentRegistry } from "../registry/AgentRegistry";
import { RoutingEngine } from "../routing/RoutingEngine";
import {
  agentQuerySchema,
  deregisterAgentSchema,
  heartbeatSchema,
  registerAgentSchema,
  resolveAgentSchema
} from "../schemas/agentSchemas";
import { RegistryError } from "../utils/errors";

const agentParamsSchema = z.object({
  id: z.string().min(1)
});

export class AgentRegistryController {
  constructor(
    private readonly registry: AgentRegistry,
    private readonly heartbeatManager: HeartbeatManager,
    private readonly routingEngine: RoutingEngine
  ) {}

  register(app: FastifyInstance): void {
    app.post("/register", { schema: { tags: ["agent-registry"], summary: "Register or update an AI agent" } }, async (request, reply) => {
      const parsed = registerAgentSchema.safeParse(request.body);
      if (!parsed.success) throw new RegistryError("Agent registration validation failed.", "VALIDATION_ERROR", 400, { issues: parsed.error.issues });
      const agent = await this.registry.register(parsed.data);
      metrics.registrationsTotal.inc({ kind: agent.kind });
      reply.code(201);
      return agent;
    });

    app.post("/heartbeat", { schema: { tags: ["agent-registry"], summary: "Record an agent heartbeat and health payload" } }, async (request) => {
      const parsed = heartbeatSchema.safeParse(request.body);
      if (!parsed.success) throw new RegistryError("Heartbeat validation failed.", "VALIDATION_ERROR", 400, { issues: parsed.error.issues });
      const agent = await this.heartbeatManager.recordHeartbeat(parsed.data);
      metrics.heartbeatsTotal.inc({ state: agent.health.state });
      return agent;
    });

    app.post("/resolve-agent", { schema: { tags: ["agent-registry"], summary: "Resolve the best runtime agent for a capability" } }, async (request) => {
      const parsed = resolveAgentSchema.safeParse(request.body);
      if (!parsed.success) throw new RegistryError("Agent resolution validation failed.", "VALIDATION_ERROR", 400, { issues: parsed.error.issues });
      try {
        const result = await this.routingEngine.resolve(parsed.data);
        metrics.resolutionsTotal.inc({ status: "resolved" });
        return result;
      } catch (error) {
        metrics.resolutionsTotal.inc({ status: "failed" });
        throw error;
      }
    });

    app.get("/agents", { schema: { tags: ["agent-registry"], summary: "List registered agents" } }, async (request) => {
      const query = agentQuerySchema.parse(request.query);
      return { agents: await this.registry.list(query) };
    });

    app.get("/agents/:id", { schema: { tags: ["agent-registry"], summary: "Get an agent by id" } }, async (request) => {
      const params = agentParamsSchema.parse(request.params);
      const query = z.object({ tenantId: z.string().min(1).default("global") }).parse(request.query);
      return this.registry.get(params.id, query.tenantId);
    });

    app.get("/capabilities", { schema: { tags: ["agent-registry"], summary: "List discoverable capabilities" } }, async (request) => {
      const query = z.object({ tenantId: z.string().min(1) }).parse(request.query);
      return { capabilities: await this.registry.capabilities(query.tenantId) };
    });

    app.post("/deregister", { schema: { tags: ["agent-registry"], summary: "Deregister an agent from routing" } }, async (request) => {
      const parsed = deregisterAgentSchema.safeParse(request.body);
      if (!parsed.success) throw new RegistryError("Agent deregistration validation failed.", "VALIDATION_ERROR", 400, { issues: parsed.error.issues });
      return this.registry.deregister(parsed.data);
    });
  }
}
