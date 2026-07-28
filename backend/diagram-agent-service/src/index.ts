import { PrismaClient } from "@prisma/client";
import type { Express } from "express";
import client from "prom-client";
import { createLogger, startService, type OpenApiDocument } from "@enterprise-copilot/shared";
import { diagramServiceConfig } from "./config/env";
import { DiagramController } from "./controllers/DiagramController";
import { createDiagramEventPublisher } from "./events";
import { createAiDiagramProvider } from "./infrastructure/ai/AiDiagramProvider";
import { DiagramRepository } from "./infrastructure/persistence/DiagramRepository";
import { registerDiagramRoutes } from "./routes/diagramRoutes";
import { DiagramService } from "./services/DiagramService";
import { initializeTelemetry } from "./telemetry";

const config = diagramServiceConfig;
const logger = createLogger("diagram-agent-service");
const prisma = new PrismaClient();

async function initializeObservability() {
  if (!config.OTEL_EXPORTER_OTLP_ENDPOINT) return;
  try {
    await initializeTelemetry("diagram-agent-service", config.OTEL_EXPORTER_OTLP_ENDPOINT);
    logger.info({ endpoint: config.OTEL_EXPORTER_OTLP_ENDPOINT }, "OpenTelemetry initialized");
  } catch (error) {
    logger.error({ err: error }, "failed to initialize OpenTelemetry");
  }
}

void initializeObservability();

const registry = new client.Registry();
client.collectDefaultMetrics({ register: registry, prefix: "diagram_agent_" });
const httpRequestDuration = new client.Histogram({
  name: "diagram_agent_http_request_duration_seconds",
  help: "HTTP request latency in seconds",
  labelNames: ["method", "route", "status_code"],
  registers: [registry],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.3, 0.5, 1, 2, 5]
});

const diagramCounters = {
  created: new client.Counter({ name: "diagram_agent_created_total", help: "Total diagrams created", registers: [registry] }),
  updated: new client.Counter({ name: "diagram_agent_updated_total", help: "Total diagrams updated", registers: [registry] }),
  exported: new client.Counter({ name: "diagram_agent_exported_total", help: "Total diagram exports", registers: [registry] }),
  generated: new client.Counter({ name: "diagram_agent_generated_total", help: "Total diagrams generated", registers: [registry] }),
  mermaidConversions: new client.Counter({
    name: "diagram_agent_mermaid_conversions_total",
    help: "Total Mermaid conversions",
    registers: [registry]
  })
};

const openApi: OpenApiDocument = {
  openapi: "3.0.3",
  info: { title: "Diagram Agent Service API", version: "1.0.0" },
  paths: {
    "/api/v1/diagrams": {
      get: { summary: "List tenant diagrams" },
      post: { summary: "Generate and persist an editable Excalidraw diagram from a natural language prompt" }
    },
    "/api/v1/diagrams/generate": { post: { summary: "Generate and persist a diagram from a prompt" } },
    "/api/v1/diagrams/workflow": { post: { summary: "Generate an editable workflow diagram" } },
    "/api/v1/diagrams/convert-mermaid": { post: { summary: "Convert Mermaid graph text into an Excalidraw scene" } },
    "/api/v1/diagrams/mermaid": { post: { summary: "Alias for Mermaid conversion" } },
    "/api/v1/diagrams/{diagramId}": {
      get: { summary: "Load a diagram with scene, prompt history, and versions" },
      put: { summary: "Save an edited Excalidraw scene as a new version" }
    },
    "/api/v1/diagrams/{diagramId}/export": { get: { summary: "Export diagram JSON" } },
    "/api/v1/diagrams/{diagramId}/versions": { get: { summary: "List diagram versions" } },
    "/api/v1/diagrams/{diagramId}/subscribe": { get: { summary: "Subscribe to diagram update events via SSE" } },
    "/api/v1/projects/{projectId}/diagrams": {
      get: { summary: "List project diagrams" },
      post: { summary: "Generate a project system map" }
    },
    "/metrics": { get: { summary: "Prometheus metrics" } }
  }
};

function createAppRoutes() {
  const repository = new DiagramRepository(prisma);
  const aiProvider = createAiDiagramProvider(config);
  const eventPublisher = createDiagramEventPublisher(config.REDIS_URL);
  const service = new DiagramService(repository, aiProvider, eventPublisher, diagramCounters);
  const controller = new DiagramController(service);

  return registerDiagramRoutesWithMetrics(controller);
}

function registerDiagramRoutesWithMetrics(controller: DiagramController) {
  return (app: Express) => {
    app.use((req, res, next) => {
      const route = req.route?.path || req.path;
      const endTimer = httpRequestDuration.startTimer({ method: req.method, route, status_code: "unknown" });
      res.once("finish", () => endTimer({ status_code: res.statusCode.toString() }));
      next();
    });

    app.get("/metrics", async (_req, res) => {
      res.setHeader("content-type", registry.contentType);
      res.send(await registry.metrics());
    });

    registerDiagramRoutes(app, controller, config);
  };
}

async function start() {
  await prisma.$connect();
  startService({
    name: "diagram-agent-service",
    port: config.PORT,
    security: {
      corsOrigins: config.CORS_ORIGINS.split(","),
      internalServiceSecret: config.INTERNAL_SERVICE_SECRET,
      publicPaths: ["/health", "/openapi.json", "/docs", "/metrics"],
      rateLimitMax: config.DIAGRAM_RATE_LIMIT_MAX,
      rateLimitWindowMs: config.DIAGRAM_RATE_LIMIT_WINDOW_MS
    },
    openApi,
    registerRoutes: createAppRoutes()
  });
}

void start();
