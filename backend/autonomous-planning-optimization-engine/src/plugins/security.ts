import fastifyCors from "@fastify/cors";
import fastifyHelmet from "@fastify/helmet";
import fastifyRateLimit from "@fastify/rate-limit";
import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";
import { config } from "../config";

export const registerSecurity = fp(async function registerSecurity(app: FastifyInstance) {
  await app.register(fastifyHelmet, {
    global: true,
    contentSecurityPolicy: config.NODE_ENV === "production" ? undefined : false
  });

  await app.register(fastifyCors, {
    origin: config.CORS_ORIGINS === "*" ? true : config.CORS_ORIGINS.split(",").map((origin) => origin.trim()),
    methods: ["GET", "POST", "OPTIONS"]
  });

  await app.register(fastifyRateLimit, {
    max: config.RATE_LIMIT_MAX,
    timeWindow: config.RATE_LIMIT_WINDOW_MS,
    keyGenerator: (request) => `${request.ip}:${request.headers["x-tenant-id"] ?? "public"}`
  });
});
