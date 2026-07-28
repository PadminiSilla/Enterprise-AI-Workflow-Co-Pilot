export type EventPriority = "low" | "normal" | "high" | "critical";

export interface TraceContext {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  sampled: boolean;
}

export interface PlatformEvent {
  id: string;
  type: string;
  source: string;
  tenantId: string;
  correlationId: string;
  causationId?: string;
  subject?: string;
  priority: EventPriority;
  payload: Record<string, unknown>;
  metadata: Record<string, unknown>;
  trace: TraceContext;
  sequence: number;
  streamId?: string;
  occurredAt: string;
  receivedAt: string;
}

export interface EventFilter {
  tenantId: string;
  type?: string;
  source?: string;
  correlationId?: string;
  subject?: string;
  from?: string;
  to?: string;
  limit: number;
}

export type SubscriptionFilter = Omit<EventFilter, "tenantId" | "limit">;

export interface Subscription {
  subscriptionId: string;
  tenantId: string;
  filters: SubscriptionFilter;
  delivery: {
    mode: "websocket" | "webhook" | "queue";
    target?: string;
  };
  createdAt: string;
}

export interface EventAggregate {
  tenantId: string;
  total: number;
  byType: Record<string, number>;
  bySource: Record<string, number>;
  byPriority: Record<string, number>;
}
