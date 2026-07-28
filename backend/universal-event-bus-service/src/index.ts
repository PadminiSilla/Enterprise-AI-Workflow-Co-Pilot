import Fastify from "fastify";
import { randomUUID } from "node:crypto";
import { config } from "./config";
import { EventBusController } from "./controllers/EventBusController";
import { EventAggregator } from "./events/EventAggregator";
import { EventPublisher } from "./events/EventPublisher";
import { WebSocketGateway } from "./events/WebSocketGateway";
import { registerMetrics } from "./plugins/metrics";
import { registerOpenApi } from "./plugins/openapi";
import { registerSecurity } from "./plugins/security";
import { DeadLetterQueue } from "./queues/DeadLetterQueue";
import { closePostgres } from "./repositories/PostgresClient";
import { EventPersistence } from "./repositories/EventPersistence";
import { EventReplayEngine } from "./replay/EventReplayEngine";
import { RedisStreamClient } from "./streams/RedisStreamClient";
import { EventSubscriber } from "./subscriptions/EventSubscriber";
import { EventBusError } from "./utils/errors";
import logger from "./utils/logger";

export async function buildServer() {
  const app = Fastify({
    logger: { level: config.LOG_LEVEL },
    genReqId: (request) =>
      (request.headers["x-request-id"] as string | undefined) ||
      (request.headers["x-correlation-id"] as string | undefined) ||
      randomUUID(),
    trustProxy: true
  });

  const persistence = new EventPersistence();
  await persistence.initialize();
  const stream = new RedisStreamClient();
  const dlq = new DeadLetterQueue();
  const subscriber = new EventSubscriber();
  const publisher = new EventPublisher(persistence, stream, dlq, subscriber);
  const replayEngine = new EventReplayEngine(persistence);
  const aggregator = new EventAggregator(persistence);

  await registerOpenApi(app);
  await registerSecurity(app);
  await registerMetrics(app);
  await new WebSocketGateway(subscriber).register(app);

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof EventBusError) {
      reply.status(error.statusCode).send({ error: error.code, message: error.message, details: error.details });
      return;
    }

    app.log.error({ error }, "Unhandled event bus error");
    reply.status(500).send({ error: "INTERNAL_SERVER_ERROR", message: "Unexpected event bus error." });
  });

  new EventBusController(publisher, subscriber, persistence, replayEngine, aggregator).register(app);

  app.get("/health", async () => ({
    status: "healthy",
    service: "universal-event-bus-service",
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  }));

  app.get("/ready", async (_request, reply) => {
    await stream.ready();
    reply.send({ status: "ready", timestamp: new Date().toISOString() });
  });

  app.addHook("onClose", async () => {
    await dlq.close();
    await stream.close();
    await closePostgres();
  });

  return app;
}

async function bootstrap() {
  const app = await buildServer();
  await app.listen({ port: config.PORT, host: config.HOST });
  app.log.info({ port: config.PORT, host: config.HOST, environment: config.NODE_ENV }, "Universal event bus service started");

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, "Shutting down universal event bus service");
    await app.close();
    process.exit(0);
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

if (process.env.NODE_ENV !== "test") {
  void bootstrap().catch((error) => {
    logger.fatal({ error }, "Failed to start universal event bus service");
    process.exit(1);
  });
}
