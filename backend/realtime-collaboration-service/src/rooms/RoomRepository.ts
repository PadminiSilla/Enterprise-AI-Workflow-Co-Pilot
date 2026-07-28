import { pool } from "../repositories/PostgresClient";
import type { CollaborationRoom } from "../types";
import { id } from "../utils/id";

export class RoomRepository {
  async create(input: { tenantId: string; resourceType: string; resourceId: string; name: string; metadata: Record<string, unknown>; createdBy: string }) {
    const result = await pool.query<CollaborationRoom>(
      `INSERT INTO collaboration_rooms (id, tenant_id, resource_type, resource_id, name, metadata, created_by)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
       ON CONFLICT (tenant_id, resource_type, resource_id)
       DO UPDATE SET name = EXCLUDED.name, metadata = EXCLUDED.metadata, updated_at = now()
       RETURNING id, tenant_id AS "tenantId", resource_type AS "resourceType", resource_id AS "resourceId",
         name, status, metadata, created_by AS "createdBy", created_at AS "createdAt", updated_at AS "updatedAt"`,
      [id("room"), input.tenantId, input.resourceType, input.resourceId, input.name, JSON.stringify(input.metadata), input.createdBy]
    );
    return result.rows[0];
  }

  async get(roomId: string) {
    const result = await pool.query<CollaborationRoom>(
      `SELECT id, tenant_id AS "tenantId", resource_type AS "resourceType", resource_id AS "resourceId",
        name, status, metadata, created_by AS "createdBy", created_at AS "createdAt", updated_at AS "updatedAt"
       FROM collaboration_rooms WHERE id = $1`,
      [roomId]
    );
    return result.rows[0] ?? null;
  }

  async join(input: { roomId: string; tenantId: string; userId: string; displayName?: string; role: string }) {
    await pool.query(
      `INSERT INTO collaboration_room_members (room_id, tenant_id, user_id, display_name, role, joined_at, left_at)
       VALUES ($1, $2, $3, $4, $5, now(), NULL)
       ON CONFLICT (room_id, user_id) DO UPDATE SET display_name = EXCLUDED.display_name, role = EXCLUDED.role, joined_at = now(), left_at = NULL`,
      [input.roomId, input.tenantId, input.userId, input.displayName ?? null, input.role]
    );
  }

  async leave(roomId: string, userId: string) {
    await pool.query(`UPDATE collaboration_room_members SET left_at = now() WHERE room_id = $1 AND user_id = $2`, [roomId, userId]);
  }
}
