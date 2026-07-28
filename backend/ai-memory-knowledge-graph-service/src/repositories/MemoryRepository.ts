import { pool } from "./PostgresClient";
import type { MemoryRecord } from "../types";
import { id } from "../utils/id";

function mapMemory(row: any): MemoryRecord {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    memoryType: row.memory_type,
    subjectType: row.subject_type,
    subjectId: row.subject_id,
    workflowId: row.workflow_id,
    executionId: row.execution_id,
    agentId: row.agent_id,
    collaborationRoomId: row.collaboration_room_id,
    title: row.title,
    content: row.content,
    summary: row.summary,
    importance: Number(row.importance),
    confidence: Number(row.confidence),
    tags: row.tags ?? [],
    metadata: row.metadata ?? {},
    source: row.source,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export class MemoryRepository {
  async store(input: {
    tenantId: string;
    memoryType: string;
    subjectType?: string;
    subjectId?: string;
    workflowId?: string;
    executionId?: string;
    agentId?: string;
    collaborationRoomId?: string;
    title: string;
    content: string;
    summary?: string;
    importance: number;
    confidence: number;
    tags: string[];
    metadata: Record<string, unknown>;
    source: string;
    expiresAt?: string;
    createdBy?: string;
  }) {
    const result = await pool.query(
      `INSERT INTO ai_memories
       (id, tenant_id, memory_type, subject_type, subject_id, workflow_id, execution_id, agent_id, collaboration_room_id,
        title, content, summary, importance, confidence, tags, metadata, source, expires_at, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16::jsonb,$17,$18,$19)
       RETURNING *`,
      [
        id("mem"),
        input.tenantId,
        input.memoryType,
        input.subjectType ?? null,
        input.subjectId ?? null,
        input.workflowId ?? null,
        input.executionId ?? null,
        input.agentId ?? null,
        input.collaborationRoomId ?? null,
        input.title,
        input.content,
        input.summary ?? null,
        input.importance,
        input.confidence,
        input.tags,
        JSON.stringify(input.metadata),
        input.source,
        input.expiresAt ?? null,
        input.createdBy ?? null
      ]
    );
    return mapMemory(result.rows[0]);
  }

  async get(tenantId: string, memoryId: string) {
    const result = await pool.query(`SELECT * FROM ai_memories WHERE tenant_id = $1 AND id = $2`, [tenantId, memoryId]);
    return result.rows[0] ? mapMemory(result.rows[0]) : null;
  }

  async countForTenant(tenantId: string) {
    const result = await pool.query(`SELECT COUNT(*) AS total FROM ai_memories WHERE tenant_id = $1`, [tenantId]);
    return Number(result.rows[0]?.total ?? 0);
  }

  async listForSummary(input: { tenantId: string; memoryIds?: string[]; workflowId?: string; agentId?: string; limit: number }) {
    const result = await pool.query(
      `SELECT * FROM ai_memories
       WHERE tenant_id = $1
         AND ($2::text[] IS NULL OR id = ANY($2))
         AND ($3::text IS NULL OR workflow_id = $3)
         AND ($4::text IS NULL OR agent_id = $4)
       ORDER BY importance DESC, created_at DESC
       LIMIT $5`,
      [
        input.tenantId,
        input.memoryIds?.length ? input.memoryIds : null,
        input.workflowId ?? null,
        input.agentId ?? null,
        input.limit
      ]
    );
    return result.rows.map(mapMemory);
  }

  async audit(input: { tenantId: string; actorId?: string; action: string; memoryId?: string; query?: string; metadata?: Record<string, unknown> }) {
    await pool.query(
      `INSERT INTO ai_memory_access_log (id, tenant_id, actor_id, action, memory_id, query, metadata)
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)`,
      [id("audit"), input.tenantId, input.actorId ?? null, input.action, input.memoryId ?? null, input.query ?? null, JSON.stringify(input.metadata ?? {})]
    );
  }
}
