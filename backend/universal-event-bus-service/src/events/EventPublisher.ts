import { randomUUID } from "node:crypto";
import type { PublishEventRequest } from "../schemas/eventSchemas";
import type { PlatformEvent } from "../types/event";
import { EventPersistence } from "../repositories/EventPersistence";
import { RedisStreamClient } from "../streams/RedisStreamClient";
import { DeadLetterQueue } from "../queues/DeadLetterQueue";
import { CorrelationManager } from "../observability/CorrelationManager";
import { TraceManager } from "../observability/TraceManager";
import { EventSubscriber } from "../subscriptions/EventSubscriber";

export class EventPublisher {
  constructor(
    private readonly persistence: EventPersistence,
    private readonly stream: RedisStreamClient,
    private readonly dlq: DeadLetterQueue,
    private readonly subscriber: EventSubscriber,
    private readonly correlationManager = new CorrelationManager(),
    private readonly traceManager = new TraceManager()
  ) {}

  async publish(request: PublishEventRequest): Promise<PlatformEvent> {
    return this.traceManager.span("event.publish", async () => {
      const now = new Date().toISOString();
      const eventWithoutSequence = {
        id: randomUUID(),
        type: request.type,
        source: request.source,
        tenantId: request.tenantId,
        correlationId: this.correlationManager.resolve(request),
        causationId: request.causationId,
        subject: request.subject,
        priority: request.priority,
        payload: request.payload,
        metadata: this.enrichMetadata(request.metadata),
        trace: this.traceManager.createTrace(request),
        occurredAt: now,
        receivedAt: now
      };

      const persisted = await this.persistence.save(eventWithoutSequence);
      try {
        const streamId = await this.stream.append(persisted);
        const event = { ...persisted, streamId };
        await this.persistence.updateStreamId(event.id, streamId);
        await this.subscriber.dispatch(event);
        return event;
      } catch (error) {
        await this.dlq.push(persisted, error);
        throw error;
      }
    });
  }

  private enrichMetadata(metadata: Record<string, unknown>): Record<string, unknown> {
    return {
      ...metadata,
      bus: "universal-event-bus-service",
      schemaVersion: "2026-05",
      enrichedAt: new Date().toISOString()
    };
  }
}
