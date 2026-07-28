import Fastify from "fastify";
import { randomUUID } from "node:crypto";
import { config } from "./config";
import { PlanningController } from "./controllers/PlanningController";
import { PlanningEngine } from "./planning/PlanningEngine";
import { WorkflowOptimizer } from "./optimization/WorkflowOptimizer";
import { SimulationEngine } from "./simulation/SimulationEngine";
import { SelfHealingCoordinator } from "./repair/SelfHealingCoordinator";
import { RecommendationEngine } from "./recommendations/RecommendationEngine";
import { PlanningRepository } from "./repositories/PlanningRepository";
import { RedisCache } from "./repositories/RedisCache";
import { GraphRepository } from "./repositories/GraphRepository";
import { PlanningQueue } from "./queues/PlanningQueue";
import { registerMetrics } from "./plugins/metrics";
import { registerOpenApi } from "./plugins/openapi";
import { registerSecurity } from "./plugins/security";
import { closePostgres } from "./repositories/PostgresClient";
import { PlanningError } from "./utils/errors";
import logger from "./utils/logger";

export async function buildServer(options: { graphRepository?: GraphRepository; queue?: PlanningQueue } = {}) {
  const app = Fastify({
    logger: { level: config.LOG_LEVEL },
    genReqId: (request) =>
      (request.headers["x-request-id"] as string | undefined) ||
      (request.headers["x-correlation-id"] as string | undefined) ||
      randomUUID(),
    trustProxy: true
  });

  const repository = new PlanningRepository();
  await repository.initialize();
  const cache = new RedisCache();
  const graphRepository = options.graphRepository ?? (config.NODE_ENV === "test" ? undefined : new GraphRepository());
  const optimizer = new WorkflowOptimizer();
  const planningEngine = new PlanningEngine(optimizer, graphRepository);
  const queue = options.queue ?? new PlanningQueue(planningEngine, repository);

  await registerOpenApi(app);
  await registerSecurity(app);
  await registerMetrics(app);

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof PlanningError) {
      reply.status(error.statusCode).send({
        error: error.code,
        message: error.message,
        details: error.details
      });
      return;
    }

    if ("issues" in error) {
      reply.status(400).send({ error: "VALIDATION_ERROR", message: error.message });
      return;
    }

    app.log.error({ error }, "Unhandled planning engine error");
    reply.status(500).send({ error: "INTERNAL_SERVER_ERROR", message: "Unexpected planning engine error." });
  });

  new PlanningController(
    planningEngine,
    optimizer,
    new SimulationEngine(),
    new SelfHealingCoordinator(),
    new RecommendationEngine(repository),
    repository,
    cache,
    queue
  ).register(app);

  app.get("/health", async () => ({
    status: "healthy",
    service: "autonomous-planning-optimization-engine",
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  }));

  app.get("/ready", async (_request, reply) => {
    await cache.ready();
    await queue.ready();
    reply.send({ status: "ready", timestamp: new Date().toISOString() });
  });

  app.addHook("onClose", async () => {
    await queue.close();
    await cache.close();
    await graphRepository?.close();
    await closePostgres();
  });

  return app;
}

async function bootstrap() {
  const graphRepository = new GraphRepository();
  const repository = new PlanningRepository();
  await repository.initialize();
  const planningEngine = new PlanningEngine(new WorkflowOptimizer(), graphRepository);
  const queue = new PlanningQueue(planningEngine, repository);
  queue.startWorker();

  const app = await buildServer({ graphRepository, queue });
  await app.listen({ port: config.PORT, host: config.HOST });
  app.log.info({ port: config.PORT, host: config.HOST, environment: config.NODE_ENV }, "Autonomous planning optimization engine started");

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, "Shutting down autonomous planning optimization engine");
    await app.close();
    process.exit(0);
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

if (process.env.NODE_ENV !== "test") {
  void bootstrap().catch((error) => {
    logger.fatal({ error }, "Failed to start autonomous planning optimization engine");
    process.exit(1);
  });
}
