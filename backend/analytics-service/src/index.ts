import {
  assertRoles,
  auditEvent,
  contextFromRequest,
  loadConfig,
  requireTenantInContext,
  startService
} from "@enterprise-copilot/shared";
import type { Express, Request, Response } from "express";
import Redis from "ioredis";
import { z } from "zod";
import { calculateKpis } from "./kpi";

const config = loadConfig(
  z.object({
    PORT: z.coerce.number().default(8109),
    REDIS_URL: z.string().default("redis://localhost:6379"),
    WORKFLOW_SERVICE_URL: z.string().url().optional(),
    ORCHESTRATION_ENGINE_URL: z.string().url().optional(),
    PROJECT_SERVICE_URL: z.string().url().optional(),
    RAG_SERVICE_URL: z.string().url().optional(),
    INTERNAL_SERVICE_SECRET: z.string().optional(),
    CORS_ORIGINS: z.string().default("http://localhost:3000"),
    LOG_LEVEL: z.string().default("info")
  })
);

const redis = new Redis(config.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 });

async function cached<T>(key: string, ttlSeconds: number, factory: () => Promise<T>): Promise<T> {
  try {
    if (redis.status === "wait") await redis.connect();
    const cachedValue = await redis.get(key);
    if (cachedValue) return JSON.parse(cachedValue) as T;
    const value = await factory();
    await redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
    return value;
  } catch {
    return factory();
  }
}

async function aggregateMetrics(tenantId: string) {
  // Service calls are intentionally isolated behind this function so real endpoints can replace these defaults.
  const input = {
    workflowRuns: 18,
    completedWorkflows: 15,
    agentRuns: 142,
    approvalQueue: 7,
    groundedAnswers: 98,
    totalAnswers: 100
  };

  return {
    tenantId,
    generatedAt: new Date().toISOString(),
    kpis: calculateKpis(input),
    metrics: [
      { label: "Active workflows", value: String(input.workflowRuns), trend: "up" },
      { label: "Agent tasks", value: String(input.agentRuns), trend: "up" },
      { label: "Approval queue", value: String(input.approvalQueue), trend: "flat" },
      { label: "Grounded answers", value: `${input.groundedAnswers}%`, trend: "up" }
    ]
  };
}

function registerRoutes(app: Express) {
  app.get("/api/v1/analytics/dashboards", async (req: Request, res: Response) => {
    const ctx = contextFromRequest(req as any);
    try {
      requireTenantInContext(ctx);
    } catch (err) {
      await auditEvent('analytics.access.denied', { reason: 'missing_tenant', attemptedBy: ctx.userId });
      return res.status(400).json({ error: 'missing_tenant' });
    }

    try {
      assertRoles(ctx, ['viewer', 'analyst', 'admin']);
    } catch (err) {
      await auditEvent('analytics.access.denied', { reason: err instanceof Error ? err.message : 'insufficient_roles', attemptedBy: ctx.userId, tenantId: ctx.tenantId });
      return res.status(403).json({ error: 'forbidden' });
    }

    const dashboard = await cached(`dashboard:${ctx.tenantId}`, 60, () => aggregateMetrics(ctx.tenantId!));
    res.json({
      dashboards: [
        {
          id: "operational-command-center",
          name: "Operational Command Center",
          ...dashboard
        }
      ]
    });
  });

  app.get("/api/v1/analytics/kpis", async (req: Request, res: Response) => {
    const ctx = contextFromRequest(req as any);
    try {
      requireTenantInContext(ctx);
    } catch (err) {
      await auditEvent('analytics.kpis.denied', { reason: 'missing_tenant', attemptedBy: ctx.userId });
      return res.status(400).json({ error: 'missing_tenant' });
    }

    try {
      assertRoles(ctx, ['analyst', 'admin']);
    } catch (err) {
      await auditEvent('analytics.kpis.denied', { reason: err instanceof Error ? err.message : 'insufficient_roles', attemptedBy: ctx.userId, tenantId: ctx.tenantId });
      return res.status(403).json({ error: 'forbidden' });
    }

    const dashboard = await cached(`dashboard:${ctx.tenantId}`, 60, () => aggregateMetrics(ctx.tenantId!));
    res.json(dashboard.kpis);
  });
}

startService({
  name: "analytics-service",
  port: config.PORT,
  security: {
    corsOrigins: config.CORS_ORIGINS.split(","),
    internalServiceSecret: config.INTERNAL_SERVICE_SECRET,
    publicPaths: ["/health", "/openapi.json", "/docs"]
  },
  openApi: {
    openapi: "3.0.3",
    info: { title: "Analytics Service API", version: "0.1.0" },
    paths: {
      "/api/v1/analytics/dashboards": { get: { summary: "Get dashboard-ready metrics" } },
      "/api/v1/analytics/kpis": { get: { summary: "Get calculated KPIs" } }
    }
  },
  registerRoutes
});
