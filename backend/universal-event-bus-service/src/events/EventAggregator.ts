import type { EventPersistence } from "../repositories/EventPersistence";
import type { EventAggregate } from "../types/event";

export class EventAggregator {
  constructor(private readonly persistence: EventPersistence) {}

  aggregateTenant(tenantId: string): Promise<EventAggregate> {
    return this.persistence.aggregate(tenantId);
  }
}
