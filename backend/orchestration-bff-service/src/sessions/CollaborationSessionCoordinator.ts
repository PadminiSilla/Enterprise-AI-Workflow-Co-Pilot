import type { DownstreamClients } from "../aggregation/DownstreamClients";
import type { TenantContext } from "../types";

export class CollaborationSessionCoordinator {
  constructor(private readonly clients: DownstreamClients) {}

  async sessionForWorkflow(workflowId: string, context: TenantContext) {
    try {
      return await this.clients.collaboration.post(`/sessions/workflows/${encodeURIComponent(workflowId)}`, { workflowId }, context);
    } catch {
      return {
        sessionId: `session-${workflowId}`,
        workflowId,
        tenantId: context.tenantId,
        participants: [{ userId: context.userId, role: "owner" }],
        shared: true
      };
    }
  }
}
