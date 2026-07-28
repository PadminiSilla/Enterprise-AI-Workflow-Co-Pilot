import { PrismaClient } from "@prisma/client";
import { loadConfig, startService, validateBody } from "@enterprise-copilot/shared";
import type { Express, Request, Response } from "express";
import { z } from "zod";
import { calculateProjectHealth, calculateProjectStatus } from "./projectLogic";
import { contextFromRequest, requireTenantInContext, assertRunOwnership, assertRoles } from '@enterprise-copilot/shared/auth/authorization';
import { auditEvent } from '@enterprise-copilot/shared/auth/audit';

const config = loadConfig(
  z.object({
    PORT: z.coerce.number().default(8106),
    DATABASE_URL: z.string().url(),
    INTERNAL_SERVICE_SECRET: z.string().optional(),
    CORS_ORIGINS: z.string().default("http://localhost:3000"),
    LOG_LEVEL: z.string().default("info")
  })
);

const prisma = new PrismaClient() as PrismaClient & Record<string, any>;

const projectBody = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
  status: z.enum(["planning", "active", "blocked", "completed", "archived"]).optional()
});

const taskBody = z.object({
  title: z.string().min(2),
  description: z.string().optional(),
  assignee: z.string().optional(),
  dueDate: z.string().datetime().optional(),
  status: z.enum(["todo", "in_progress", "blocked", "done"]).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional()
});

async function refreshProjectStatus(projectId: string) {
  const tasks = await prisma.task.findMany({ where: { projectId }, select: { status: true } });
  const status = calculateProjectStatus(tasks);
  const health = calculateProjectHealth(tasks);
  return prisma.project.update({ where: { id: projectId }, data: { status, health } });
}

function registerRoutes(app: Express) {
  app.get("/api/v1/projects", async (req: Request, res: Response) => {
    const ctx = contextFromRequest(req as any);
    try {
      requireTenantInContext(ctx);
      assertRoles(ctx, ["viewer", "analyst", "admin", "manager"]);
    } catch (err) {
      await auditEvent('project.list.denied', { reason: err instanceof Error ? err.message : 'unauthorized', attemptedBy: ctx.userId });
      return res.status(403).json({ error: 'forbidden' });
    }
    const projects = await prisma.project.findMany({
      where: { tenantId: ctx.tenantId! },
      include: { tasks: true },
      orderBy: { updatedAt: "desc" }
    });
    res.json({ projects });
  });

  app.post("/api/v1/projects", validateBody(projectBody), async (req: Request, res: Response) => {
    const ctx = contextFromRequest(req as any);
    try {
      requireTenantInContext(ctx);
      assertRoles(ctx, ["workflow-owner", "admin", "manager"]);
    } catch (err) {
      await auditEvent('project.create.denied', { reason: err instanceof Error ? err.message : 'unauthorized', attemptedBy: ctx.userId });
      return res.status(403).json({ error: 'forbidden' });
    }
    const project = await prisma.project.create({
      data: {
        tenantId: ctx.tenantId!,
        name: req.body.name,
        description: req.body.description,
        status: req.body.status || "planning"
      }
    });
    res.status(201).json(project);
  });

  app.get("/api/v1/projects/:projectId", async (req: Request, res: Response) => {
    const ctx = contextFromRequest(req as any);
    try {
      requireTenantInContext(ctx);
      assertRoles(ctx, ["viewer", "analyst", "admin", "manager"]);
    } catch (err) {
      await auditEvent('project.get.denied', { reason: err instanceof Error ? err.message : 'unauthorized', attemptedBy: ctx.userId });
      return res.status(403).json({ error: 'forbidden' });
    }
    const project = await prisma.project.findFirst({
      where: { id: req.params.projectId, tenantId: ctx.tenantId! },
      include: { tasks: true }
    });
    if (!project) {
      res.status(404).json({ error: "project_not_found" });
      return;
    }
    res.json(project);
  });

  app.put("/api/v1/projects/:projectId", validateBody(projectBody.partial()), async (req: Request, res: Response) => {
    const ctx = contextFromRequest(req as any);
    try {
      requireTenantInContext(ctx);
      assertRoles(ctx, ["workflow-owner", "admin", "manager"]);
    } catch (err) {
      await auditEvent('project.update.denied', { reason: err instanceof Error ? err.message : 'unauthorized', attemptedBy: ctx.userId });
      return res.status(403).json({ error: 'forbidden' });
    }

    const project = await prisma.project.updateMany({
      where: { id: req.params.projectId, tenantId: ctx.tenantId! },
      data: req.body
    });
    if (project.count === 0) {
      res.status(404).json({ error: "project_not_found" });
      return;
    }
    res.json(await prisma.project.findUnique({ where: { id: req.params.projectId }, include: { tasks: true } }));
  });

  app.delete("/api/v1/projects/:projectId", async (req: Request, res: Response) => {
    const ctx = contextFromRequest(req as any);
    try {
      requireTenantInContext(ctx);
      assertRoles(ctx, ["workflow-owner", "admin", "manager"]);
    } catch (err) {
      await auditEvent('project.delete.denied', { reason: err instanceof Error ? err.message : 'unauthorized', attemptedBy: ctx.userId });
      return res.status(403).json({ error: 'forbidden' });
    }

    const project = await prisma.project.findFirst({ where: { id: req.params.projectId, tenantId: ctx.tenantId! } });
    if (!project) {
      res.status(404).json({ error: "project_not_found" });
      return;
    }
    await prisma.project.delete({ where: { id: project.id } });
    res.status(204).send();
  });

  app.post("/api/v1/projects/:projectId/tasks", validateBody(taskBody), async (req: Request, res: Response) => {
    const ctx = contextFromRequest(req as any);
    try {
      requireTenantInContext(ctx);
      assertRoles(ctx, ["workflow-owner", "admin", "manager"]);
    } catch (err) {
      await auditEvent('task.create.denied', { reason: err instanceof Error ? err.message : 'unauthorized', attemptedBy: ctx.userId });
      return res.status(403).json({ error: 'forbidden' });
    }

    const project = await prisma.project.findFirst({ where: { id: req.params.projectId, tenantId: ctx.tenantId! } });
    if (!project) {
      await auditEvent('task.create.denied', { reason: 'project_not_found_or_forbidden', attemptedBy: ctx.userId, tenantId: ctx.tenantId, projectId: req.params.projectId });
      res.status(404).json({ error: "project_not_found" });
      return;
    }

    // optional workflow linkage validation
    if ((req.body as any).workflowId) {
      try {
        await assertRunOwnership((req.body as any).workflowId, ctx);
      } catch (err) {
        await auditEvent('task.create.denied', { reason: 'workflow_linkage_invalid', attemptedBy: ctx.userId, tenantId: ctx.tenantId, workflowId: (req.body as any).workflowId });
        return res.status(403).json({ error: 'invalid_workflow_linkage' });
      }
    }

    const task = await prisma.task.create({
      data: {
        projectId: project.id,
        tenantId: ctx.tenantId!,
        title: req.body.title,
        description: req.body.description,
        assignee: req.body.assignee,
        dueDate: req.body.dueDate ? new Date(req.body.dueDate) : undefined,
        status: req.body.status || "todo",
        priority: req.body.priority || "medium"
      }
    });
    await refreshProjectStatus(project.id);
    res.status(201).json(task);
  });

  app.patch("/api/v1/projects/:projectId/tasks/:taskId", validateBody(taskBody.partial()), async (req: Request, res: Response) => {
    const ctx = contextFromRequest(req as any);
    try {
      requireTenantInContext(ctx);
      assertRoles(ctx, ["workflow-owner", "admin", "manager"]);
    } catch (err) {
      await auditEvent('task.update.denied', { reason: err instanceof Error ? err.message : 'unauthorized', attemptedBy: ctx.userId });
      return res.status(403).json({ error: 'forbidden' });
    }

    const task = await prisma.task.findFirst({
      where: { id: req.params.taskId, projectId: req.params.projectId, tenantId: ctx.tenantId! }
    });
    if (!task) {
      res.status(404).json({ error: "task_not_found" });
      return;
    }
    const updatedTask = await prisma.task.update({
      where: { id: task.id },
      data: {
        ...req.body,
        dueDate: req.body.dueDate ? new Date(req.body.dueDate) : undefined
      }
    });
    await refreshProjectStatus(req.params.projectId);
    res.json(updatedTask);
  });

  app.delete("/api/v1/projects/:projectId/tasks/:taskId", async (req: Request, res: Response) => {
    const ctx = contextFromRequest(req as any);
    try {
      requireTenantInContext(ctx);
      assertRoles(ctx, ["workflow-owner", "admin", "manager"]);
    } catch (err) {
      await auditEvent('task.delete.denied', { reason: err instanceof Error ? err.message : 'unauthorized', attemptedBy: ctx.userId });
      return res.status(403).json({ error: 'forbidden' });
    }

    const task = await prisma.task.findFirst({
      where: { id: req.params.taskId, projectId: req.params.projectId, tenantId: ctx.tenantId! }
    });
    if (!task) {
      res.status(404).json({ error: "task_not_found" });
      return;
    }
    await prisma.task.delete({ where: { id: task.id } });
    await refreshProjectStatus(req.params.projectId);
    res.status(204).send();
  });
}

startService({
  name: "project-service",
  port: config.PORT,
  security: {
    corsOrigins: config.CORS_ORIGINS.split(","),
    internalServiceSecret: config.INTERNAL_SERVICE_SECRET,
    publicPaths: ["/health", "/openapi.json", "/docs"]
  },
  openApi: {
    openapi: "3.0.3",
    info: { title: "Project Service API", version: "0.1.0" },
    paths: {
      "/api/v1/projects": { get: { summary: "List projects" }, post: { summary: "Create project" } },
      "/api/v1/projects/{projectId}": { get: { summary: "Get project" }, put: { summary: "Update project" }, delete: { summary: "Delete project" } },
      "/api/v1/projects/{projectId}/tasks": { post: { summary: "Create task" } },
      "/api/v1/projects/{projectId}/tasks/{taskId}": { patch: { summary: "Update task" }, delete: { summary: "Delete task" } }
    }
  },
  registerRoutes
});
