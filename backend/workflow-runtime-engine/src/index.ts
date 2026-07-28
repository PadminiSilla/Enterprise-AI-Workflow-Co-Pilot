import Fastify from "fastify";
import { randomUUID } from "node:crypto";
import { AgentInvoker } from "./agents/AgentInvoker";
import { config } from "./config";
import { WorkflowRuntimeController } from "./controllers/WorkflowRuntimeController";
import { EventBus } from "./events/EventBus";
import { WebSocketGateway } from "./events/WebSocketGateway";
import { StepExecutor } from "./executors/StepExecutor";
import { registerMetrics, metrics } from "./plugins/metrics";
import { registerOpenApi } from "./plugins/openapi";
import { registerSecurity } from "./plugins/security";
import { WorkflowQueue } from "./queues/WorkflowQueue";
import { closePostgres } from "./repositories/PostgresClient";
import { ExecutionRepository } from "./repositories/ExecutionRepository";
import { RetryManager } from "./runtime/RetryManager";
import { WorkflowExecutionEngine } from "./runtime/WorkflowExecutionEngine";
import { StateManager } from "./state/StateManager";
import { RuntimeError } from "./utils/errors";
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

  const repository = new ExecutionRepository();
  await repository.initialize();
  const eventBus = new EventBus(repository);
  const stateManager = new StateManager(repository);
  const agentInvoker = new AgentInvoker();
  const stepExecutor = new StepExecutor(agentInvoker);
  const engine = new WorkflowExecutionEngine(stateManager, stepExecutor, new RetryManager(), eventBus);
  const queue = new WorkflowQueue(engine);
  queue.startWorker();

  eventBus.subscribe((event) => {
    if (event.type.startsWith("step.")) metrics.stepTotal.inc({ tenantId: event.tenantId, type: event.type });
  });

  await registerOpenApi(app);
  await registerSecurity(app);
  await registerMetrics(app);
  await new WebSocketGateway(eventBus, repository).register(app);

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof RuntimeError) {
      reply.status(error.statusCode).send({
        error: error.code,
        message: error.message,
        details: error.details
      });
      return;
    }

    app.log.error({ error }, "Unhandled runtime error");
    reply.status(500).send({ error: "INTERNAL_SERVER_ERROR", message: "Unexpected workflow runtime error." });
  });

  new WorkflowRuntimeController(engine, stateManager, repository, queue).register(app);

  app.get("/health", async () => ({
    status: "healthy",
    service: "workflow-runtime-engine",
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  }));

  app.get("/ready", async (_request, reply) => {
    await queue.ready();
    reply.send({ status: "ready", timestamp: new Date().toISOString() });
  });

  app.addHook("onClose", async () => {
    await queue.close();
    await agentInvoker.close();
    await eventBus.close();
    await closePostgres();
  });

  return app;
}

async function bootstrap() {
  const app = await buildServer();
  await app.listen({ port: config.PORT, host: config.HOST });
  app.log.info({ port: config.PORT, host: config.HOST, environment: config.NODE_ENV }, "Workflow runtime engine started");

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, "Shutting down workflow runtime engine");
    await app.close();
    process.exit(0);
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

if (process.env.NODE_ENV !== "test") {
  void bootstrap().catch((error) => {
    logger.fatal({ error }, "Failed to start workflow runtime engine");
    process.exit(1);
  });
}
