import { config } from "../config";
import { pool } from "../repositories/PostgresClient";
import { getRedis } from "../repositories/RedisClient";
import type { AuthorizationRequest } from "../types";
import { RoleHierarchyResolver } from "./RoleHierarchyResolver";

export class PermissionResolver {
  private hierarchy = new RoleHierarchyResolver();

  async resolve(request: AuthorizationRequest) {
    const cacheKey = `authz:permissions:${request.tenantId}:${request.subject.type}:${request.subject.id}:${request.resource.type}:${request.resource.id ?? "*"}`;
    const cached = await getRedis().get(cacheKey);
    if (cached) return JSON.parse(cached) as string[];

    const assignedRoles = await pool.query<{ role_id: string }>(
      `SELECT role_id FROM authz_subject_roles
       WHERE tenant_id = $1 AND subject_id = $2 AND subject_type = $3
         AND (expires_at IS NULL OR expires_at > now())
         AND (resource_type IS NULL OR resource_type = $4)
         AND (resource_id IS NULL OR resource_id = $5)`,
      [request.tenantId, request.subject.id, request.subject.type, request.resource.type, request.resource.id ?? null]
    );

    const namedRoles = request.subject.roles.length
      ? await pool.query<{ id: string }>(
          `SELECT id FROM authz_roles WHERE tenant_id = $1 AND name = ANY($2)`,
          [request.tenantId, request.subject.roles]
        )
      : { rows: [] };

    const roleIds = await this.hierarchy.expandRoleIds(
      request.tenantId,
      Array.from(new Set([...assignedRoles.rows.map((row) => row.role_id), ...namedRoles.rows.map((row) => row.id)]))
    );

    const permissionRows = roleIds.length
      ? await pool.query<{ resource: string; action: string; scope: string }>(
          `SELECT DISTINCT p.resource, p.action, p.scope
           FROM authz_role_permissions rp
           INNER JOIN authz_permissions p ON p.id = rp.permission_id
           WHERE rp.role_id = ANY($1)`,
          [roleIds]
        )
      : { rows: [] };

    const permissions = Array.from(
      new Set([
        ...(request.subject.permissions ?? []),
        ...permissionRows.rows.map((row) => `${row.resource}:${row.action}:${row.scope}`)
      ])
    );
    await getRedis().set(cacheKey, JSON.stringify(permissions), "EX", config.PERMISSION_CACHE_TTL_SECONDS);
    return permissions;
  }
}
