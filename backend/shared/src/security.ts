import type { NextFunction, Request, Response } from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { AppError } from "./errors";

export type SecurityOptions = {
  corsOrigins?: string[];
  rateLimitWindowMs?: number;
  rateLimitMax?: number;
  internalServiceSecret?: string;
  publicPaths?: string[];
};

function sanitizeValue(value: unknown): unknown {
  if (typeof value === "string") {
    return value.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "").trim();
  }

  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([key]) => !key.startsWith("$") && !key.includes("."))
        .map(([key, child]) => [key, sanitizeValue(child)])
    );
  }

  return value;
}

export function inputSanitizer(req: Request, _res: Response, next: NextFunction) {
  req.body = sanitizeValue(req.body);
  req.query = sanitizeValue(req.query) as Request["query"];
  req.params = sanitizeValue(req.params) as Request["params"];
  next();
}

export function createCorsMiddleware(origins: string[] = ["http://localhost:3000"]) {
  return cors({
    origin(origin, callback) {
      if (!origin || origins.includes("*") || origins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new AppError(403, "cors_denied", "Origin is not allowed"));
    },
    credentials: true,
    allowedHeaders: ["authorization", "content-type", "x-api-key", "x-tenant-id", "x-user-id", "x-internal-service-secret"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
  });
}

export function createRateLimiter(windowMs = 60_000, max = 120) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false
  });
}

export function internalServiceGuard(secret?: string, publicPaths: string[] = ["/health", "/openapi.json", "/docs"]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!secret || publicPaths.some((path) => req.path === path || req.path.startsWith(`${path}/`))) {
      next();
      return;
    }

    if (req.header("x-internal-service-secret") !== secret) {
      next(new AppError(401, "internal_service_unauthorized", "Invalid internal service secret"));
      return;
    }

    next();
  };
}

export function securityMiddleware(options: SecurityOptions = {}) {
  return [
    helmet(),
    createCorsMiddleware(options.corsOrigins),
    createRateLimiter(options.rateLimitWindowMs, options.rateLimitMax),
    inputSanitizer,
    internalServiceGuard(options.internalServiceSecret, options.publicPaths)
  ];
}
