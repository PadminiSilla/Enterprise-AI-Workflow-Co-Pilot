import { pool } from "../repositories/PostgresClient";

export class RoleHierarchyResolver {
  async expandRoleIds(tenantId: string, roleIds: string[]) {
    if (roleIds.length === 0) return [];
    const result = await pool.query<{ id: string }>(
      `WITH RECURSIVE role_tree AS (
         SELECT id FROM authz_roles WHERE tenant_id = $1 AND id = ANY($2)
         UNION
         SELECT i.parent_role_id AS id
         FROM authz_role_inheritance i
         INNER JOIN role_tree rt ON i.child_role_id = rt.id
         WHERE i.tenant_id = $1
       )
       SELECT DISTINCT id FROM role_tree`,
      [tenantId, roleIds]
    );
    return result.rows.map((row) => row.id);
  }
}
