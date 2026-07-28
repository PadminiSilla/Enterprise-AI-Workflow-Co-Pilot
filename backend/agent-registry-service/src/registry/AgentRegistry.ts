import { config } from "../config";
import type { AgentEventBus } from "../events/AgentEventBus";
import type { AgentRepository, AgentFilters } from "../repositories/AgentRepository";
import type { DeregisterAgentRequest, RegisterAgentRequest } from "../schemas/agentSchemas";
import type { AgentMetadata } from "../types/agent";
import { RegistryError } from "../utils/errors";

export class AgentRegistry {
  constructor(
    private readonly repository: AgentRepository,
    private readonly eventBus: AgentEventBus,
    private readonly heartbeatTtlMs = config.HEARTBEAT_TTL_MS
  ) {}

  async register(request: RegisterAgentRequest): Promise<AgentMetadata> {
    const existing = await this.repository.findById(request.agentId, request.tenantId);
    const now = new Date().toISOString();
    const agent: AgentMetadata = {
      agentId: request.agentId,
      name: request.name,
      kind: request.kind,
      version: request.version,
      capabilities: Array.from(new Set<string>(request.capabilities)).sort(),
      status: "registered",
      health: {
        state: "unknown",
        heartbeatTtlMs: this.heartbeatTtlMs,
        details: {}
      },
      tenantId: request.tenantId,
      costProfile: request.costProfile,
      performanceMetrics: request.performanceMetrics,
      endpoint: request.endpoint,
      region: request.region,
      metadata: request.metadata,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now
    };

    await this.repository.upsert(agent);
    await this.eventBus.publish({
      type: "agent.registered",
      agentId: agent.agentId,
      tenantId: agent.tenantId,
      payload: { kind: agent.kind, version: agent.version, capabilities: agent.capabilities }
    });
    return agent;
  }

  async deregister(request: DeregisterAgentRequest): Promise<AgentMetadata> {
    const existing = await this.repository.findById(request.agentId, request.tenantId);
    if (!existing) {
      throw new RegistryError(`Agent '${request.agentId}' is not registered for tenant '${request.tenantId}'.`, "AGENT_NOT_FOUND", 404);
    }

    const updated: AgentMetadata = {
      ...existing,
      status: "deregistered",
      updatedAt: new Date().toISOString(),
      metadata: { ...existing.metadata, deregisterReason: request.reason }
    };

    await this.repository.upsert(updated);
    await this.eventBus.publish({
      type: "agent.deregistered",
      agentId: updated.agentId,
      tenantId: updated.tenantId,
      payload: { reason: request.reason }
    });
    return updated;
  }

  async get(agentId: string, tenantId: string): Promise<AgentMetadata> {
    const agent = await this.repository.findById(agentId, tenantId);
    if (!agent) throw new RegistryError(`Agent '${agentId}' was not found.`, "AGENT_NOT_FOUND", 404);
    return agent;
  }

  list(filters: AgentFilters): Promise<AgentMetadata[]> {
    return this.repository.list(filters);
  }

  capabilities(tenantId: string): Promise<string[]> {
    return this.repository.capabilities(tenantId);
  }
}
