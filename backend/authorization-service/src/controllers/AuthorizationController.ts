import type { FastifyReply, FastifyRequest } from "fastify";
import { AuthorizationEngine } from "../authorization/AuthorizationEngine";
import { metrics } from "../plugins/metrics";
import { AuthorizationRepository } from "../repositories/AuthorizationRepository";
import {
  apiTokenSchema,
  assignRoleSchema,
  authorizeSchema,
  parseBody,
  permissionSchema,
  policySchema,
  roleSchema
} from "../schemas/authorizationSchemas";
import { ApiTokenManager } from "../tokens/ApiTokenManager";
import { AuditTrailService } from "../audit/AuditTrailService";

const repository = new AuthorizationRepository();
const engine = new AuthorizationEngine();

export class AuthorizationController {
  static async createRole(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(roleSchema, request.body);
    const role = await repository.createRole(body);
    await AuditTrailService.record({
      tenantId: body.tenantId,
      actorId: request.authzActor?.id,
      actorType: request.authzActor?.type,
      action: "role.created",
      resourceType: "role",
      resourceId: role.id
    });
    reply.status(201).send({ success: true, data: { role } });
  }

  static async listRoles(request: FastifyRequest, reply: FastifyReply) {
    const tenantId = requireTenantQuery(request);
    reply.send({ success: true, data: { roles: await repository.listRoles(tenantId) } });
  }

  static async createPermission(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(permissionSchema, request.body);
    const permission = await repository.createPermission(body);
    if ((request.body as { roleId?: string }).roleId) {
      await repository.assignPermission((request.body as { roleId: string }).roleId, permission.id);
    }
    await AuditTrailService.record({
      tenantId: body.tenantId,
      actorId: request.authzActor?.id,
      actorType: request.authzActor?.type,
      action: "permission.created",
      resourceType: "permission",
      resourceId: permission.id
    });
    reply.status(201).send({ success: true, data: { permission } });
  }

  static async listPermissions(request: FastifyRequest, reply: FastifyReply) {
    const tenantId = requireTenantQuery(request);
    reply.send({ success: true, data: { permissions: await repository.listPermissions(tenantId) } });
  }

  static async assignRole(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(assignRoleSchema, request.body);
    const assignment = await repository.assignRole(body);
    await AuditTrailService.record({
      tenantId: body.tenantId,
      actorId: request.authzActor?.id,
      actorType: request.authzActor?.type,
      action: "role.assigned",
      resourceType: body.resourceType ?? "tenant",
      resourceId: body.resourceId,
      details: { subjectId: body.subjectId, subjectType: body.subjectType, roleId: body.roleId }
    });
    reply.status(201).send({ success: true, data: { assignment } });
  }

  static async authorize(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(authorizeSchema, request.body);
    const decision = await engine.authorize(body);
    metrics.decisions?.inc({ decision: decision.decision });
    reply.status(decision.allowed ? 200 : 403).send({ success: decision.allowed, data: { decision } });
  }

  static async createPolicy(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(policySchema, request.body);
    const policy = await repository.upsertPolicy(body);
    await AuditTrailService.record({
      tenantId: body.tenantId,
      actorId: request.authzActor?.id,
      actorType: request.authzActor?.type,
      action: "policy.upserted",
      resourceType: "policy",
      resourceId: policy.id
    });
    reply.status(201).send({ success: true, data: { policy } });
  }

  static async listPolicies(request: FastifyRequest, reply: FastifyReply) {
    const tenantId = requireTenantQuery(request);
    reply.send({ success: true, data: { policies: await repository.listPolicies(tenantId) } });
  }

  static async createApiToken(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(apiTokenSchema, request.body);
    const result = await ApiTokenManager.create({ ...body, actorId: request.authzActor?.id });
    reply.status(201).send({ success: true, data: result });
  }
}

function requireTenantQuery(request: FastifyRequest) {
  const tenantId = (request.query as { tenantId?: string }).tenantId;
  if (!tenantId) throw new Error("tenantId query parameter is required");
  return tenantId;
}
