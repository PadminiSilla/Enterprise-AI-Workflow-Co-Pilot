import { AuthorizationEngine } from "./AuthorizationEngine";
import type { AuthSubject } from "../types";

export class EventVisibilityFilter {
  constructor(private readonly engine = new AuthorizationEngine()) {}

  async filter<T extends { id?: string; tenantId: string; workflowId?: string; projectId?: string; attributes?: Record<string, unknown> }>(
    tenantId: string,
    subject: AuthSubject,
    events: T[]
  ) {
    const visible: T[] = [];
    for (const event of events) {
      const decision = await this.engine.authorize({
        tenantId,
        subject,
        action: "read",
        resource: {
          type: "events",
          id: event.id,
          tenantId: event.tenantId,
          workflowId: event.workflowId,
          projectId: event.projectId,
          attributes: event.attributes
        }
      });
      if (decision.allowed) visible.push(event);
    }
    return visible;
  }
}
