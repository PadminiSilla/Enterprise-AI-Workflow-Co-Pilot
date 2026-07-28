import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";
import client from "prom-client";

export const metrics = {
  registry: new client.Registry(),
  wsMessages: undefined as unknown as client.Counter<string>,
  requestDuration: undefined as unknown as client.Histogram<string>
};

export const registerMetrics = fp(async function registerMetrics(app: FastifyInstance) {
  client.collectDefaultMetrics({ register: metrics.registry, prefix: "realtime_collaboration_" });
  metrics.wsMessages = new client.Counter({
    name: "realtime_collaboration_ws_messages_total",
    help: "WebSocket messages processed by type",
    labelNames: ["type"],
    registers: [metrics.registry]
  });
  metrics.requestDuration = new client.Histogram({
    name: "realtime_collaboration_http_request_duration_seconds",
    help: "HTTP request latency in seconds",
    labelNames: ["method", "route", "status_code"],
    registers: [metrics.registry]
  });
  app.addHook("onRequest", async (request) => {
    request.metricsEndTimer = metrics.requestDuration.startTimer({ method: request.method, route: request.url, status_code: "unknown" });
  });
  app.addHook("onResponse", async (request, reply) => {
    request.metricsEndTimer?.({ status_code: reply.statusCode.toString() });
  });
  app.get("/metrics", async (_request, reply) => {
    reply.header("content-type", metrics.registry.contentType);
    return metrics.registry.metrics();
  });
});
