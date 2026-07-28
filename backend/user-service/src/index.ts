import { PrismaClient } from "@prisma/client";
import { AppError, loadConfig, requireTenant, startService, validateBody } from "@enterprise-copilot/shared";
import type { Express, Request, Response } from "express";
import { z } from "zod";
import { canEditProfile, isAdminRole } from "./userLogic";

const config = loadConfig(
  z.object({
    PORT: z.coerce.number().default(8111),
    USER_DATABASE_URL: z.string().url(),
    CORS_ORIGINS: z.string().default("http://localhost:3000"),
    INTERNAL_SERVICE_SECRET: z.string().optional(),
    LOG_LEVEL: z.string().default("info")
  })
);

const prisma = new PrismaClient() as PrismaClient & Record<string, any>;

const profileBody = z.object({
  id: z.string().min(2),
  email: z.string().email(),
  displayName: z.string().optional(),
  title: z.string().optional(),
  department: z.string().optional(),
  avatarUrl: z.string().url().optional(),
  locale: z.string().default("en-US"),
  timezone: z.string().default("UTC"),
  metadata: z.record(z.unknown()).optional()
});

const updateProfileBody = profileBody.omit({ id: true, email: true }).partial();

function authContext(req: Request) {
  return {
    userId: req.header("x-user-id") || "",
    roles: (req.header("x-user-roles") || "").split(",").filter(Boolean)
  };
}

async function audit(req: Request, action: string, targetId?: string, metadata?: unknown) {
  const tenantId = requireTenant(req);
  const actor = authContext(req);
  await prisma.userAuditEvent.create({
    data: { tenantId, actorId: actor.userId, targetId, action, metadata: metadata as object }
  });
}

function registerRoutes(app: Express) {
  app.get("/api/v1/users/me", async (req: Request, res: Response) => {
    const tenantId = requireTenant(req);
    const { userId } = authContext(req);
    const profile = await prisma.userProfile.findFirst({ where: { id: userId, tenantId } });
    if (!profile) throw new AppError(404, "profile_not_found", "User profile was not found");
    res.json(profile);
  });

  app.get("/api/v1/users", async (req: Request, res: Response) => {
    const tenantId = requireTenant(req);
    const { roles } = authContext(req);
    if (!isAdminRole(roles)) throw new AppError(403, "forbidden", "Only platform admins can list users");
    const users = await prisma.userProfile.findMany({ where: { tenantId }, orderBy: { displayName: "asc" } });
    res.json({ users });
  });

  app.post("/api/v1/users", validateBody(profileBody), async (req: Request, res: Response) => {
    const tenantId = requireTenant(req);
    const { roles } = authContext(req);
    if (!isAdminRole(roles)) throw new AppError(403, "forbidden", "Only platform admins can create users");
    const profile = await prisma.userProfile.create({ data: { ...req.body, tenantId } });
    await audit(req, "user.created", profile.id);
    res.status(201).json(profile);
  });

  app.patch("/api/v1/users/:userId", validateBody(updateProfileBody), async (req: Request, res: Response) => {
    const tenantId = requireTenant(req);
    const { userId, roles } = authContext(req);
    if (!canEditProfile(userId, req.params.userId, roles)) {
      throw new AppError(403, "forbidden", "You cannot edit this profile");
    }
    const existing = await prisma.userProfile.findFirst({ where: { id: req.params.userId, tenantId } });
    if (!existing) throw new AppError(404, "profile_not_found", "User profile was not found");
    const profile = await prisma.userProfile.update({ where: { id: existing.id }, data: req.body });
    await audit(req, "user.updated", profile.id, req.body);
    res.json(profile);
  });

  app.delete("/api/v1/users/:userId", async (req: Request, res: Response) => {
    const tenantId = requireTenant(req);
    const { roles } = authContext(req);
    if (!isAdminRole(roles)) throw new AppError(403, "forbidden", "Only platform admins can delete users");
    const existing = await prisma.userProfile.findFirst({ where: { id: req.params.userId, tenantId } });
    if (!existing) throw new AppError(404, "profile_not_found", "User profile was not found");
    await prisma.userProfile.delete({ where: { id: existing.id } });
    await audit(req, "user.deleted", existing.id);
    res.status(204).send();
  });
}

startService({
  name: "user-service",
  port: config.PORT,
  security: {
    corsOrigins: config.CORS_ORIGINS.split(","),
    internalServiceSecret: config.INTERNAL_SERVICE_SECRET,
    publicPaths: ["/health", "/openapi.json", "/docs"]
  },
  openApi: {
    openapi: "3.0.3",
    info: { title: "User Service API", version: "0.1.0" },
    paths: {
      "/api/v1/users/me": { get: { summary: "Get current user profile" } },
      "/api/v1/users": { get: { summary: "List users" }, post: { summary: "Create user profile" } },
      "/api/v1/users/{userId}": { patch: { summary: "Update user profile" }, delete: { summary: "Delete user profile" } }
    }
  },
  registerRoutes
});
