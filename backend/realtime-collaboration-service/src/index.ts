import Fastify from "fastify";
import { randomUUID } from "node:crypto";
import { CollaborationEngine } from "./collaboration/CollaborationEngine";
import { config } from "./config";
import { RoomController } from "./controllers/RoomController";
import { registerActor } from "./plugins/actor";
import { registerMetrics } from "./plugins/metrics";
import { registerOpenApi } from "./plugins/openapi";
import { registerSecurity } from "./plugins/security";
import { closePostgres, pool } from "./repositories/PostgresClient";
import { closeRedis, getRedis } from "./repositories/RedisClient";
import logger from "./utils/logger";
import { WebSocketGateway } from "./websocket/WebSocketGateway";

export async function buildServer() {
  const app = Fastify({
    logger: { level: config.LOG_LEVEL },
    genReqId: (request) =>
      (request.headers["x-request-id"] as string | undefined) ||
      (request.headers["x-correlation-id"] as string | undefined) ||
      randomUUID(),
    trustProxy: true
  });

  const engine = new CollaborationEngine();
  await registerOpenApi(app);
  await registerSecurity(app);
  await registerMetrics(app);
  await registerActor(app);
  await new WebSocketGateway(engine).register(app);
  new RoomController(engine).register(app);

  app.setErrorHandler((error, _request, reply) => {
    app.log.error({ error }, "Collaboration service error");
    reply.status(500).send({ success: false, error: { code: "INTERNAL_ERROR", message: error.message } });
  });

  app.get("/health", async () => ({
    status: "healthy",
    service: "realtime-collaboration-service",
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  }));

  app.get("/ready", async (_request, reply) => {
    await pool.query("SELECT 1");
    await getRedis().ping();
    reply.send({ status: "ready", timestamp: new Date().toISOString() });
  });

  app.addHook("onClose", async () => {
    await closeRedis();
    await closePostgres();
  });

  return app;
}

async function bootstrap() {
  const app = await buildServer();
  await app.listen({ port: config.PORT, host: config.HOST });
  app.log.info({ port: config.PORT, host: config.HOST }, "Realtime collaboration service started");

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, "Shutting down realtime collaboration service");
    await app.close();
    process.exit(0);
  };
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

if (process.env.NODE_ENV !== "test") {
  void bootstrap().catch((error) => {
    logger.fatal({ error }, "Failed to start realtime collaboration service");
    process.exit(1);
  });
}
