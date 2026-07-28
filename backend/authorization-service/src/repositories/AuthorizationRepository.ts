import { pool } from "./PostgresClient";
import { id } from "../utils/id";
import type { PermissionRecord, PolicyRecord, RoleRecord } from "../types";

function rows<T>(result: { rows: T[] }) {
  return result.rows;
}

export class AuthorizationRepository {
  async createRole(input: { tenantId: string; name: string; description?: string; inheritsRoleIds?: string[] }) {
    const roleId = id("role");
    const result = await pool.query<RoleRecord>(
      `INSERT INTO authz_roles (id, tenant_id, name, description)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (tenant_id, name) DO UPDATE SET description = EXCLUDED.description, updated_at = now()
       RETURNING id, tenant_id AS "tenantId", name, description, is_system AS "isSystem"`,
      [roleId, input.tenantId, input.name, input.description ?? null]
    );

    for (const parentRoleId of input.inheritsRoleIds ?? []) {
      await pool.query(
        `INSERT INTO authz_role_inheritance (tenant_id, parent_role_id, child_role_id)
         VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
        [input.tenantId, parentRoleId, result.rows[0].id]
      );
    }
    return result.rows[0];
  }

  async listRoles(tenantId?: string) {
    const result = tenantId
      ? await pool.query<RoleRecord>(
          `SELECT id, tenant_id AS "tenantId", name, description, is_system AS "isSystem" FROM authz_roles WHERE tenant_id = $1 ORDER BY name`,
          [tenantId]
        )
      : await pool.query<RoleRecord>(
          `SELECT id, tenant_id AS "tenantId", name, description, is_system AS "isSystem" FROM authz_roles ORDER BY tenant_id, name`
        );
    return rows(result);
  }

  async createPermission(input: { tenantId: string; resource: string; action: string; scope: string; description?: string }) {
    const result = await pool.query<PermissionRecord>(
      `INSERT INTO authz_permissions (id, tenant_id, resource, action, scope, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (tenant_id, resource, action, scope) DO UPDATE SET description = EXCLUDED.description, updated_at = now()
       RETURNING id, tenant_id AS "tenantId", resource, action, scope, description`,
      [id("perm"), input.tenantId, input.resource, input.action, input.scope, input.description ?? null]
    );
    return result.rows[0];
  }

  async listPermissions(tenantId?: string) {
    const result = tenantId
      ? await pool.query<PermissionRecord>(
          `SELECT id, tenant_id AS "tenantId", resource, action, scope, description FROM authz_permissions WHERE tenant_id = $1 ORDER BY resource, action`,
          [tenantId]
        )
      : await pool.query<PermissionRecord>(
          `SELECT id, tenant_id AS "tenantId", resource, action, scope, description FROM authz_permissions ORDER BY tenant_id, resource, action`
        );
    return rows(result);
  }

  async assignPermission(roleId: string, permissionId: string) {
    await pool.query(
      `INSERT INTO authz_role_permissions (role_id, permission_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [roleId, permissionId]
    );
  }

  async assignRole(input: {
    tenantId: string;
    subjectId: string;
    subjectType: string;
    roleId: string;
    resourceType?: string;
    resourceId?: string;
    expiresAt?: string;
  }) {
    const result = await pool.query(
      `INSERT INTO authz_subject_roles (id, tenant_id, subject_id, subject_type, role_id, resource_type, resource_id, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (tenant_id, subject_id, subject_type, role_id, resource_type, resource_id)
       DO UPDATE SET expires_at = EXCLUDED.expires_at
       RETURNING *`,
      [
        id("assignment"),
        input.tenantId,
        input.subjectId,
        input.subjectType,
        input.roleId,
        input.resourceType ?? null,
        input.resourceId ?? null,
        input.expiresAt ?? null
      ]
    );
    return result.rows[0];
  }

  async upsertPolicy(input: Omit<PolicyRecord, "id"> & { id?: string }) {
    const result = await pool.query<PolicyRecord>(
      `INSERT INTO authz_policies (id, tenant_id, name, effect, priority, resources, actions, subjects, conditions, enabled)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10)
       ON CONFLICT (tenant_id, name) DO UPDATE SET
         effect = EXCLUDED.effect, priority = EXCLUDED.priority, resources = EXCLUDED.resources,
         actions = EXCLUDED.actions, subjects = EXCLUDED.subjects, conditions = EXCLUDED.conditions,
         enabled = EXCLUDED.enabled, updated_at = now()
       RETURNING id, tenant_id AS "tenantId", name, effect, priority, resources, actions, subjects, conditions, enabled`,
      [
        input.id ?? id("policy"),
        input.tenantId,
        input.name,
        input.effect,
        input.priority,
        input.resources,
        input.actions,
        input.subjects,
        JSON.stringify(input.conditions),
        input.enabled
      ]
    );
    return result.rows[0];
  }

  async listPolicies(tenantId?: string) {
    const result = tenantId
      ? await pool.query<PolicyRecord>(
          `SELECT id, tenant_id AS "tenantId", name, effect, priority, resources, actions, subjects, conditions, enabled
           FROM authz_policies WHERE tenant_id = $1 ORDER BY priority ASC, name ASC`,
          [tenantId]
        )
      : await pool.query<PolicyRecord>(
          `SELECT id, tenant_id AS "tenantId", name, effect, priority, resources, actions, subjects, conditions, enabled
           FROM authz_policies ORDER BY tenant_id, priority ASC, name ASC`
        );
    return rows(result);
  }
}
