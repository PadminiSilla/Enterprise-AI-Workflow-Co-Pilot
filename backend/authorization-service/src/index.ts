import Fastify, { type FastifyInstance } from "fastify";
import { randomUUID } from "node:crypto";
import { config } from "./config";
import { closePostgres, pool } from "./repositories/PostgresClient";
import { closeRedis, getRedis } from "./repositories/RedisClient";
import { registerAuth } from "./middleware/auth";
import { registerAuthorizationRoutes } from "./routes/authorizationRoutes";
import { registerMetrics } from "./plugins/metrics";
import { registerOpenApi } from "./plugins/openapi";
import { registerSecurity } from "./plugins/security";
import { logger } from "./utils/logger";

export async function buildServer() {
  const app = Fastify({
    logger: { level: config.LOG_LEVEL },
    genReqId: (request) =>
      (request.headers["x-request-id"] as string | undefined) ||
      (request.headers["x-correlation-id"] as string | undefined) ||
      randomUUID(),
    trustProxy: true
  }) as FastifyInstance;

  await registerOpenApi(app);
  await registerSecurity(app);
  await registerMetrics(app);
  await registerAuth(app);
  await registerAuthorizationRoutes(app);

  app.setErrorHandler((error, _request, reply) => {
    const statusCode = "statusCode" in error && typeof error.statusCode === "number" ? error.statusCode : 500;
    reply.status(statusCode).send({
      success: false,
      error: {
        code: statusCode >= 500 ? "INTERNAL_ERROR" : "INVALID_REQUEST",
        message: error.message
      }
    });
  });

  app.get("/health", async () => ({
    status: "healthy",
    service: "authorization-service",
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  }));

  app.get("/ready", async (_request, reply) => {
    await pool.query("SELECT 1");
    await getRedis().ping();
    reply.send({ status: "ready", timestamp: new Date().toISOString() });
  });

  return app;
}

async function bootstrap() {
  const app = await buildServer();
  await app.listen({ host: config.HOST, port: config.PORT });
  logger.info({ port: config.PORT, host: config.HOST }, "Authorization Service started");

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "Shutting down Authorization Service");
    await app.close();
    await closeRedis();
    await closePostgres();
    process.exit(0);
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

if (process.env.NODE_ENV !== "test") {
  void bootstrap();
}
