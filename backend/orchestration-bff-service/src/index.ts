import Fastify from "fastify";
import { randomUUID } from "node:crypto";
import { createDownstreamClients } from "./aggregation/DownstreamClients";
import { MarketplaceAggregator } from "./aggregation/MarketplaceAggregator";
import { TraceAssembler } from "./aggregation/TraceAssembler";
import { WorkspaceAggregator } from "./aggregation/WorkspaceAggregator";
import { CrossServiceCache } from "./cache/CrossServiceCache";
import { config } from "./config";
import { OrchestrationController } from "./controllers/OrchestrationController";
import { CopilotContextAssembler } from "./context/CopilotContextAssembler";
import { WorkflowHydrator } from "./hydration/WorkflowHydrator";
import { registerMetrics } from "./plugins/metrics";
import { registerOpenApi } from "./plugins/openapi";
import { registerSecurity } from "./plugins/security";
import { StreamingCoordinator } from "./streaming/StreamingCoordinator";
import { BffError } from "./utils/errors";
import logger from "./utils/logger";
import { UnifiedRealtimeGateway } from "./websocket/UnifiedRealtimeGateway";

export async function buildServer(options: { cache?: CrossServiceCache } = {}) {
  const app = Fastify({
    logger: { level: config.LOG_LEVEL },
    genReqId: (request) => (request.headers["x-request-id"] as string | undefined) || (request.headers["x-correlation-id"] as string | undefined) || randomUUID(),
    trustProxy: true
  });

  await registerOpenApi(app);
  await registerSecurity(app);
  await registerMetrics(app);

  const cache = options.cache ?? new CrossServiceCache();
  const clients = createDownstreamClients();
  const workflowHydrator = new WorkflowHydrator(clients, cache);
  const traceAssembler = new TraceAssembler(clients, cache);
  const workspaceAggregator = new WorkspaceAggregator(clients, workflowHydrator, cache);
  const copilotContextAssembler = new CopilotContextAssembler(clients, workflowHydrator, traceAssembler);
  const marketplaceAggregator = new MarketplaceAggregator(clients, cache);
  const streamingCoordinator = new StreamingCoordinator(copilotContextAssembler);

  new OrchestrationController(workspaceAggregator, workflowHydrator, traceAssembler, copilotContextAssembler, marketplaceAggregator, streamingCoordinator).register(app);
  await new UnifiedRealtimeGateway(workspaceAggregator).register(app);

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof BffError) {
      reply.status(error.statusCode).send({ error: error.code, message: error.message, details: error.details });
      return;
    }
    if ("issues" in error) {
      reply.status(400).send({ error: "VALIDATION_ERROR", message: error.message });
      return;
    }
    app.log.error({ error }, "Unhandled BFF request error");
    reply.status(500).send({ error: "INTERNAL_SERVER_ERROR", message: "Unexpected orchestration BFF error." });
  });

  app.get("/health", async () => ({
    status: "healthy",
    service: "orchestration-bff-service",
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  }));

  app.get("/ready", async () => ({ status: "ready", timestamp: new Date().toISOString() }));

  app.addHook("onClose", async () => {
    await cache.close();
  });

  return app;
}

async function bootstrap() {
  const app = await buildServer();
  const shutdown = async (signal: string) => {
    app.log.info({ signal }, "Shutting down orchestration BFF service");
    await app.close();
    process.exit(0);
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));

  await app.listen({ port: config.PORT, host: config.HOST });
  app.log.info({ port: config.PORT, host: config.HOST, environment: config.NODE_ENV }, "Orchestration BFF service started");
}

if (process.env.NODE_ENV !== "test") {
  void bootstrap().catch((error) => {
    logger.fatal({ error }, "Failed to start orchestration BFF service");
    process.exit(1);
  });
}
