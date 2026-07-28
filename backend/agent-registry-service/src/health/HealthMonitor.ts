import { config } from "../config";
import type { AgentRepository } from "../repositories/AgentRepository";
import type { AgentEventBus } from "../events/AgentEventBus";

export class HealthMonitor {
  constructor(
    private readonly repository: AgentRepository,
    private readonly eventBus: AgentEventBus,
    private readonly heartbeatTtlMs = config.HEARTBEAT_TTL_MS
  ) {}

  async sweep(): Promise<number> {
    const agents = await this.repository.listActiveForHealthSweep();
    const now = Date.now();
    let changed = 0;

    for (const agent of agents) {
      const heartbeatAt = agent.health.lastHeartbeatAt ? Date.parse(agent.health.lastHeartbeatAt) : 0;
      if (now - heartbeatAt <= this.heartbeatTtlMs) continue;

      await this.repository.updateStatus(agent.agentId, agent.tenantId, "offline", new Date().toISOString());
      await this.eventBus.publish({
        type: "agent.health.changed",
        agentId: agent.agentId,
        tenantId: agent.tenantId,
        payload: { previousStatus: agent.status, status: "offline", reason: "heartbeat_expired" }
      });
      changed += 1;
    }

    return changed;
  }
}
