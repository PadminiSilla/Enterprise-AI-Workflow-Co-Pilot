import Fastify from "fastify";
import { randomUUID } from "node:crypto";
import { config } from "./config";
import { AgentRegistryController } from "./controllers/AgentRegistryController";
import { AgentEventBus } from "./events/AgentEventBus";
import { HeartbeatManager } from "./health/HeartbeatManager";
import { HealthMonitor } from "./health/HealthMonitor";
import { registerMetrics } from "./plugins/metrics";
import { registerOpenApi } from "./plugins/openapi";
import { registerSecurity } from "./plugins/security";
import { AgentRegistry } from "./registry/AgentRegistry";
import { closePostgres } from "./repositories/PostgresClient";
import { AgentRepository } from "./repositories/AgentRepository";
import { RoutingEngine } from "./routing/RoutingEngine";
import { RegistryError } from "./utils/errors";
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

  const repository = new AgentRepository();
  await repository.initialize();
  const eventBus = new AgentEventBus();
  const registry = new AgentRegistry(repository, eventBus);
  const heartbeatManager = new HeartbeatManager(repository, eventBus);
  const healthMonitor = new HealthMonitor(repository, eventBus);
  const routingEngine = new RoutingEngine(repository, eventBus);

  await registerOpenApi(app);
  await registerSecurity(app);
  await registerMetrics(app);

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof RegistryError) {
      reply.status(error.statusCode).send({
        error: error.code,
        message: error.message,
        details: error.details
      });
      return;
    }

    app.log.error({ error }, "Unhandled agent registry error");
    reply.status(500).send({ error: "INTERNAL_SERVER_ERROR", message: "Unexpected agent registry error." });
  });

  new AgentRegistryController(registry, heartbeatManager, routingEngine).register(app);

  app.get("/health", async () => ({
    status: "healthy",
    service: "agent-registry-service",
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  }));

  app.get("/ready", async (_request, reply) => {
    await eventBus.ready();
    reply.send({ status: "ready", timestamp: new Date().toISOString() });
  });

  const sweepTimer = setInterval(() => {
    void healthMonitor.sweep().catch((error) => app.log.error({ error }, "Health monitor sweep failed"));
  }, Math.min(config.HEARTBEAT_TTL_MS, 30000));
  sweepTimer.unref();

  app.addHook("onClose", async () => {
    clearInterval(sweepTimer);
    await eventBus.close();
    await closePostgres();
  });

  return app;
}

async function bootstrap() {
  const app = await buildServer();
  await app.listen({ port: config.PORT, host: config.HOST });
  app.log.info({ port: config.PORT, host: config.HOST, environment: config.NODE_ENV }, "Agent registry service started");

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, "Shutting down agent registry service");
    await app.close();
    process.exit(0);
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

if (process.env.NODE_ENV !== "test") {
  void bootstrap().catch((error) => {
    logger.fatal({ error }, "Failed to start agent registry service");
    process.exit(1);
  });
}
