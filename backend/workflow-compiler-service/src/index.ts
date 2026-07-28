import Fastify from "fastify";
import { randomUUID } from "node:crypto";
import { config } from "./config";
import { WorkflowController } from "./controllers/WorkflowController";
import { registerMetrics } from "./plugins/metrics";
import { registerOpenApi } from "./plugins/openapi";
import { registerSecurity } from "./plugins/security";
import { WorkflowCompilerService } from "./services/WorkflowCompilerService";
import { WorkflowQueue } from "./services/WorkflowQueue";
import { WorkflowCompilerError } from "./utils/errors";
import logger from "./utils/logger";

export async function buildServer(options: { queue?: WorkflowQueue } = {}) {
  const app = Fastify({
    logger: { level: config.LOG_LEVEL },
    genReqId: (request) =>
      (request.headers["x-request-id"] as string | undefined) ||
      (request.headers["x-correlation-id"] as string | undefined) ||
      randomUUID(),
    trustProxy: true
  });

  await registerOpenApi(app);
  await registerSecurity(app);
  await registerMetrics(app);

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof WorkflowCompilerError) {
      reply.status(error.statusCode).send({
        error: error.name,
        message: error.message,
        issues: error.issues
      });
      return;
    }

    if ("issues" in error) {
      reply.status(400).send({
        error: "VALIDATION_ERROR",
        message: error.message
      });
      return;
    }

    app.log.error({ error }, "Unhandled request error");
    reply.status(500).send({
      error: "INTERNAL_SERVER_ERROR",
      message: "Unexpected workflow compiler error."
    });
  });

  const service = new WorkflowCompilerService(undefined, undefined, undefined, options.queue);
  new WorkflowController(service).register(app);

  app.get("/health", async () => ({
    status: "healthy",
    service: "workflow-compiler-service",
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  }));

  app.get("/ready", async (_request, reply) => {
    if (options.queue) await options.queue.ready();
    reply.send({ status: "ready", timestamp: new Date().toISOString() });
  });

  return app;
}

async function bootstrap() {
  const queue = new WorkflowQueue();
  const app = await buildServer({ queue });

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, "Shutting down workflow compiler service");
    await app.close();
    await queue.close();
    process.exit(0);
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));

  await app.listen({ port: config.PORT, host: config.HOST });
  app.log.info({ port: config.PORT, host: config.HOST, environment: config.NODE_ENV }, "Workflow compiler service started");
}

if (process.env.NODE_ENV !== "test") {
  void bootstrap().catch((error) => {
    logger.fatal({ error }, "Failed to start workflow compiler service");
    process.exit(1);
  });
}
