import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";
import client from "prom-client";

export const metrics = {
  registry: new client.Registry(),
  requestDuration: undefined as unknown as client.Histogram<string>,
  aggregationTotal: undefined as unknown as client.Counter<string>,
  streamChunks: undefined as unknown as client.Counter<string>,
  wsMessages: undefined as unknown as client.Counter<string>
};

export const registerMetrics = fp(async function registerMetrics(app: FastifyInstance) {
  client.collectDefaultMetrics({ register: metrics.registry, prefix: "orchestration_bff_" });

  metrics.requestDuration = new client.Histogram({
    name: "orchestration_bff_http_request_duration_seconds",
    help: "HTTP request latency in seconds",
    labelNames: ["method", "route", "status_code"],
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.3, 0.5, 1, 2, 5],
    registers: [metrics.registry]
  });

  metrics.aggregationTotal = new client.Counter({
    name: "orchestration_bff_aggregation_total",
    help: "Total BFF aggregation operations",
    labelNames: ["type", "status"],
    registers: [metrics.registry]
  });

  metrics.streamChunks = new client.Counter({
    name: "orchestration_bff_stream_chunks_total",
    help: "Total streamed copilot chunks",
    labelNames: ["mode"],
    registers: [metrics.registry]
  });

  metrics.wsMessages = new client.Counter({
    name: "orchestration_bff_ws_messages_total",
    help: "Total websocket messages",
    labelNames: ["type"],
    registers: [metrics.registry]
  });

  app.addHook("onRequest", async (request) => {
    request.metricsEndTimer = metrics.requestDuration.startTimer({
      method: request.method,
      route: request.url,
      status_code: "unknown"
    });
  });

  app.addHook("onResponse", async (request, reply) => {
    request.metricsEndTimer?.({ status_code: reply.statusCode.toString() });
  });

  app.get("/metrics", async (_request, reply) => {
    reply.header("content-type", metrics.registry.contentType);
    return metrics.registry.metrics();
  });
});

declare module "fastify" {
  interface FastifyRequest {
    metricsEndTimer?: (labels?: Record<string, string>) => number;
  }
}
