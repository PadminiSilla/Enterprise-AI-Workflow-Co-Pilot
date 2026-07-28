import { pool } from "../repositories/PostgresClient";
import { id } from "../utils/id";

export class CommentService {
  async create(input: { roomId: string; tenantId: string; actorId: string; body: string; anchor: Record<string, unknown> }) {
    const result = await pool.query(
      `INSERT INTO collaboration_comments (id, room_id, tenant_id, actor_id, body, anchor)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       RETURNING id, room_id, tenant_id, actor_id, body, anchor, created_at`,
      [id("comment"), input.roomId, input.tenantId, input.actorId, input.body, JSON.stringify(input.anchor)]
    );
    return result.rows[0];
  }
}
