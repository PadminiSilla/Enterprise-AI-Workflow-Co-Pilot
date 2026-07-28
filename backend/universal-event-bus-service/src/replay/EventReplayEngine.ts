import type { EventPersistence } from "../repositories/EventPersistence";
import type { PlatformEvent } from "../types/event";

export class EventReplayEngine {
  constructor(private readonly persistence: EventPersistence) {}

  async replay(correlationId: string, tenantId: string): Promise<{ correlationId: string; tenantId: string; events: PlatformEvent[] }> {
    return { correlationId, tenantId, events: await this.persistence.replay(correlationId, tenantId) };
  }
}
