import { config } from "../config";
import type { HeartbeatRequest } from "../schemas/agentSchemas";
import type { AgentMetadata } from "../types/agent";
import { RegistryError } from "../utils/errors";
import type { AgentEventBus } from "../events/AgentEventBus";
import type { AgentRepository } from "../repositories/AgentRepository";

export class HeartbeatManager {
  constructor(
    private readonly repository: AgentRepository,
    private readonly eventBus: AgentEventBus,
    private readonly heartbeatTtlMs = config.HEARTBEAT_TTL_MS
  ) {}

  async recordHeartbeat(request: HeartbeatRequest): Promise<AgentMetadata> {
    const existing = await this.repository.findById(request.agentId, request.tenantId);
    if (!existing) {
      throw new RegistryError(`Agent '${request.agentId}' is not registered for tenant '${request.tenantId}'.`, "AGENT_NOT_FOUND", 404);
    }

    const updated: AgentMetadata = {
      ...existing,
      status: request.status,
      health: {
        state: request.health.state,
        lastHeartbeatAt: new Date().toISOString(),
        heartbeatTtlMs: this.heartbeatTtlMs,
        details: request.health.details
      },
      performanceMetrics: {
        ...existing.performanceMetrics,
        ...request.performanceMetrics
      },
      updatedAt: new Date().toISOString()
    };

    await this.repository.upsert(updated);
    await this.eventBus.publish({
      type: "agent.heartbeat",
      agentId: updated.agentId,
      tenantId: updated.tenantId,
      payload: { health: updated.health, status: updated.status }
    });
    return updated;
  }
}
