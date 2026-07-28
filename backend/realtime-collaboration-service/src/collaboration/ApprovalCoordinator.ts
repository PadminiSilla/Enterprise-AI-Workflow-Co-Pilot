import { pool } from "../repositories/PostgresClient";
import { id } from "../utils/id";

export class ApprovalCoordinator {
  async request(input: { roomId: string; tenantId: string; requesterId: string; approverId?: string; subject: Record<string, unknown> }) {
    const result = await pool.query(
      `INSERT INTO collaboration_approvals (id, room_id, tenant_id, requester_id, approver_id, subject)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       RETURNING *`,
      [id("approval"), input.roomId, input.tenantId, input.requesterId, input.approverId ?? null, JSON.stringify(input.subject)]
    );
    return result.rows[0];
  }

  async complete(input: { approvalId: string; approved: boolean; approverId: string; decisionNote?: string }) {
    const result = await pool.query(
      `UPDATE collaboration_approvals
       SET status = $2, approver_id = $3, decision_note = $4, completed_at = now()
       WHERE id = $1 RETURNING *`,
      [input.approvalId, input.approved ? "approved" : "rejected", input.approverId, input.decisionNote ?? null]
    );
    return result.rows[0];
  }
}
