import { pool } from "../repositories/PostgresClient";
import type { HistoryEvent, WebSocketEnvelope } from "../types";
import { id } from "../utils/id";

export class CollaborationHistoryService {
  async append(event: WebSocketEnvelope, yUpdate?: Uint8Array) {
    const result = await pool.query<HistoryEvent>(
      `INSERT INTO collaboration_history (id, room_id, tenant_id, actor_id, event_type, payload, y_update)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
       RETURNING id, room_id AS "roomId", tenant_id AS "tenantId", actor_id AS "actorId",
        event_type AS "eventType", payload, sequence::text, created_at AS "createdAt"`,
      [
        id("hist"),
        event.roomId,
        event.tenantId,
        event.user.id,
        event.type,
        JSON.stringify(event.payload ?? {}),
        yUpdate ? Buffer.from(yUpdate) : null
      ]
    );
    return result.rows[0];
  }

  async list(roomId: string, limit = 200) {
    const result = await pool.query<HistoryEvent>(
      `SELECT id, room_id AS "roomId", tenant_id AS "tenantId", actor_id AS "actorId",
        event_type AS "eventType", payload, sequence::text, created_at AS "createdAt"
       FROM collaboration_history WHERE room_id = $1 ORDER BY sequence ASC LIMIT $2`,
      [roomId, limit]
    );
    return result.rows;
  }
}
