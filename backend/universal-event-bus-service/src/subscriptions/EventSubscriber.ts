import { randomUUID } from "node:crypto";
import type { SubscribeRequest } from "../schemas/eventSchemas";
import type { PlatformEvent, Subscription } from "../types/event";
import { EventRouter } from "../events/EventRouter";

type SubscriptionHandler = (event: PlatformEvent, subscription: Subscription) => void | Promise<void>;

export class EventSubscriber {
  private readonly subscriptions = new Map<string, Subscription>();
  private readonly handlers = new Set<SubscriptionHandler>();

  constructor(private readonly router = new EventRouter()) {}

  create(request: SubscribeRequest): Subscription {
    const subscription: Subscription = {
      subscriptionId: randomUUID(),
      tenantId: request.tenantId,
      filters: request.filters,
      delivery: request.delivery,
      createdAt: new Date().toISOString()
    };
    this.subscriptions.set(subscription.subscriptionId, subscription);
    return subscription;
  }

  onEvent(handler: SubscriptionHandler): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  async dispatch(event: PlatformEvent): Promise<void> {
    const matches = [...this.subscriptions.values()].filter((subscription) => this.router.matches(event, subscription));
    await Promise.all(matches.map((subscription) => Promise.all([...this.handlers].map((handler) => handler(event, subscription)))));
  }
}
