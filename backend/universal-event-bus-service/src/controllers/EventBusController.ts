import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { EventAggregator } from "../events/EventAggregator";
import { EventPublisher } from "../events/EventPublisher";
import { metrics } from "../plugins/metrics";
import { EventPersistence } from "../repositories/EventPersistence";
import { EventReplayEngine } from "../replay/EventReplayEngine";
import { eventQuerySchema, publishEventSchema, subscribeSchema } from "../schemas/eventSchemas";
import { EventSubscriber } from "../subscriptions/EventSubscriber";
import { EventBusError } from "../utils/errors";

export class EventBusController {
  constructor(
    private readonly publisher: EventPublisher,
    private readonly subscriber: EventSubscriber,
    private readonly persistence: EventPersistence,
    private readonly replayEngine: EventReplayEngine,
    private readonly aggregator: EventAggregator
  ) {}

  register(app: FastifyInstance): void {
    app.post("/publish", { schema: { tags: ["event-bus"], summary: "Publish a platform event" } }, async (request, reply) => {
      const parsed = publishEventSchema.safeParse(request.body);
      if (!parsed.success) throw new EventBusError("Publish request validation failed.", "VALIDATION_ERROR", 400, { issues: parsed.error.issues });
      const event = await this.publisher.publish(parsed.data);
      metrics.publishedTotal.inc({ tenant_id: event.tenantId, type: event.type, priority: event.priority });
      reply.code(201);
      return event;
    });

    app.post("/subscribe", { schema: { tags: ["event-bus"], summary: "Create a realtime event subscription" } }, async (request, reply) => {
      const parsed = subscribeSchema.safeParse(request.body);
      if (!parsed.success) throw new EventBusError("Subscribe request validation failed.", "VALIDATION_ERROR", 400, { issues: parsed.error.issues });
      const subscription = this.subscriber.create(parsed.data);
      metrics.subscriptionsTotal.inc({ tenant_id: subscription.tenantId, mode: subscription.delivery.mode });
      reply.code(201);
      return subscription;
    });

    app.get("/events", { schema: { tags: ["event-bus"], summary: "Search persisted events" } }, async (request) => {
      const query = eventQuerySchema.parse(request.query);
      return { events: await this.persistence.search(query) };
    });

    app.get("/events/:id", { schema: { tags: ["event-bus"], summary: "Get a persisted event by id" } }, async (request) => {
      const params = z.object({ id: z.string().min(1) }).parse(request.params);
      const query = z.object({ tenantId: z.string().min(1) }).parse(request.query);
      const event = await this.persistence.getById(params.id, query.tenantId);
      if (!event) throw new EventBusError(`Event '${params.id}' was not found.`, "EVENT_NOT_FOUND", 404);
      return event;
    });

    app.get("/replay/:correlationId", { schema: { tags: ["event-bus"], summary: "Replay events by correlation id" } }, async (request) => {
      const params = z.object({ correlationId: z.string().min(1) }).parse(request.params);
      const query = z.object({ tenantId: z.string().min(1) }).parse(request.query);
      return this.replayEngine.replay(params.correlationId, query.tenantId);
    });

    app.get("/events/aggregate/:tenantId", { schema: { tags: ["event-bus"], summary: "Aggregate event analytics for a tenant" } }, async (request) => {
      const params = z.object({ tenantId: z.string().min(1) }).parse(request.params);
      return this.aggregator.aggregateTenant(params.tenantId);
    });
  }
}
