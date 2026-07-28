import { z } from "zod";
import { actions, resources } from "../types";

const slug = z.string().min(1).max(160);
const resourceType = z.enum(resources).or(z.string().min(1));
const action = z.enum(actions).or(z.string().min(1));

export const roleSchema = z.object({
  tenantId: slug,
  name: z.string().min(1).max(120),
  description: z.string().max(500).optional(),
  inheritsRoleIds: z.array(z.string()).default([])
});

export const permissionSchema = z.object({
  tenantId: slug,
  resource: resourceType,
  action,
  scope: z.enum(["global", "tenant", "project", "workflow", "resource"]).default("tenant"),
  description: z.string().max(500).optional()
});

export const assignRoleSchema = z.object({
  tenantId: slug,
  subjectId: z.string().min(1),
  subjectType: z.enum(["user", "service", "agent", "api_token"]).default("user"),
  roleId: z.string().min(1),
  resourceType: z.string().optional(),
  resourceId: z.string().optional(),
  expiresAt: z.string().datetime().optional()
});

export const policySchema = z.object({
  tenantId: slug,
  name: z.string().min(1).max(160),
  effect: z.enum(["allow", "deny"]),
  priority: z.number().int().default(100),
  resources: z.array(resourceType).min(1),
  actions: z.array(action).min(1),
  subjects: z.array(z.string()).default(["*"]),
  conditions: z.record(z.unknown()).default({}),
  enabled: z.boolean().default(true)
});

export const authorizeSchema = z.object({
  tenantId: slug,
  subject: z.object({
    id: z.string().min(1),
    type: z.enum(["user", "service", "agent", "api_token"]).default("user"),
    tenantId: slug,
    roles: z.array(z.string()).default([]),
    permissions: z.array(z.string()).optional(),
    attributes: z.record(z.unknown()).optional()
  }),
  resource: z.object({
    type: resourceType,
    id: z.string().optional(),
    tenantId: slug,
    ownerId: z.string().optional(),
    teamId: z.string().optional(),
    projectId: z.string().optional(),
    workflowId: z.string().optional(),
    attributes: z.record(z.unknown()).optional()
  }),
  action,
  context: z.object({
    correlationId: z.string().optional(),
    ipAddress: z.string().optional(),
    userAgent: z.string().optional(),
    now: z.string().datetime().optional(),
    attributes: z.record(z.unknown()).optional()
  }).optional()
});

export const apiTokenSchema = z.object({
  tenantId: slug,
  subjectId: z.string().min(1),
  label: z.string().min(1).max(120),
  scopes: z.array(z.string()).min(1),
  resourceConstraints: z.record(z.unknown()).default({}),
  expiresAt: z.string().datetime().optional()
});

export function parseBody<TSchema extends z.ZodTypeAny>(schema: TSchema, value: unknown): z.infer<TSchema> {
  return schema.parse(value);
}
