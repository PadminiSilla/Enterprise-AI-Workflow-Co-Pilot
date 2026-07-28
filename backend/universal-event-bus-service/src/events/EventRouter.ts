import type { PlatformEvent, Subscription } from "../types/event";

export class EventRouter {
  matches(event: PlatformEvent, subscription: Subscription): boolean {
    const filters = subscription.filters;
    return (
      subscription.tenantId === event.tenantId &&
      (!filters.type || filters.type === event.type) &&
      (!filters.source || filters.source === event.source) &&
      (!filters.correlationId || filters.correlationId === event.correlationId) &&
      (!filters.subject || filters.subject === event.subject)
    );
  }
}
