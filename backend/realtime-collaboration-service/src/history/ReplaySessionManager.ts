import { pool } from "../repositories/PostgresClient";
import { id } from "../utils/id";
import { CollaborationHistoryService } from "./CollaborationHistoryService";

export class ReplaySessionManager {
  constructor(private readonly history = new CollaborationHistoryService()) {}

  async create(input: { roomId: string; tenantId: string; createdBy: string; fromSequence?: number; toSequence?: number }) {
    const result = await pool.query(
      `INSERT INTO collaboration_replay_sessions (id, room_id, tenant_id, created_by, from_sequence, to_sequence)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [id("replay"), input.roomId, input.tenantId, input.createdBy, input.fromSequence ?? null, input.toSequence ?? null]
    );
    const events = await this.history.list(input.roomId, 1000);
    return {
      session: result.rows[0],
      events: events.filter((event) => {
        const sequence = Number(event.sequence);
        return (!input.fromSequence || sequence >= input.fromSequence) && (!input.toSequence || sequence <= input.toSequence);
      })
    };
  }
}
