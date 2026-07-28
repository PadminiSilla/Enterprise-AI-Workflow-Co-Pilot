import { pool } from "../repositories/PostgresClient";
import type { ResourceDescriptor } from "../types";

export class ResourceOwnershipManager {
  async hydrate(resource: ResourceDescriptor): Promise<ResourceDescriptor> {
    if (!resource.id) return resource;
    const result = await pool.query<{
      owner_id: string;
      team_id: string | null;
      project_id: string | null;
      workflow_id: string | null;
      attributes: Record<string, unknown>;
    }>(
      `SELECT owner_id, team_id, project_id, workflow_id, attributes
       FROM authz_resource_ownership
       WHERE tenant_id = $1 AND resource_type = $2 AND resource_id = $3`,
      [resource.tenantId, resource.type, resource.id]
    );
    const owner = result.rows[0];
    if (!owner) return resource;
    return {
      ...resource,
      ownerId: resource.ownerId ?? owner.owner_id,
      teamId: resource.teamId ?? owner.team_id ?? undefined,
      projectId: resource.projectId ?? owner.project_id ?? undefined,
      workflowId: resource.workflowId ?? owner.workflow_id ?? undefined,
      attributes: { ...owner.attributes, ...(resource.attributes ?? {}) }
    };
  }
}
