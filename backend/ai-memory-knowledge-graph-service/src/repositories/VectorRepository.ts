import { pool } from "./PostgresClient";
import type { MemoryRecord } from "../types";

export class VectorRepository {
  async upsert(input: { memoryId: string; tenantId: string; embedding: number[]; model: string }) {
    await pool.query(
      `INSERT INTO ai_memory_embeddings (memory_id, tenant_id, dimensions, embedding, model)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (memory_id) DO UPDATE SET embedding = EXCLUDED.embedding, dimensions = EXCLUDED.dimensions, model = EXCLUDED.model, created_at = now()`,
      [input.memoryId, input.tenantId, input.embedding.length, input.embedding, input.model]
    );
  }

  async candidates(input: { tenantId: string; memoryTypes?: string[]; workflowId?: string; executionId?: string; agentId?: string; tags?: string[]; limit: number }) {
    const result = await pool.query<{ memory: MemoryRecord; embedding: number[] }>(
      `SELECT jsonb_build_object(
          'id', m.id,
          'tenantId', m.tenant_id,
          'memoryType', m.memory_type,
          'subjectType', m.subject_type,
          'subjectId', m.subject_id,
          'workflowId', m.workflow_id,
          'executionId', m.execution_id,
          'agentId', m.agent_id,
          'collaborationRoomId', m.collaboration_room_id,
          'title', m.title,
          'content', m.content,
          'summary', m.summary,
          'importance', m.importance,
          'confidence', m.confidence,
          'tags', m.tags,
          'metadata', m.metadata,
          'source', m.source,
          'createdBy', m.created_by,
          'createdAt', m.created_at,
          'updatedAt', m.updated_at
        ) AS memory, e.embedding
       FROM ai_memory_embeddings e
       INNER JOIN ai_memories m ON m.id = e.memory_id
       WHERE m.tenant_id = $1
         AND ($2::text[] IS NULL OR m.memory_type = ANY($2))
         AND ($3::text IS NULL OR m.workflow_id = $3)
         AND ($4::text IS NULL OR m.execution_id = $4)
         AND ($5::text IS NULL OR m.agent_id = $5)
         AND ($6::text[] IS NULL OR m.tags && $6)
         AND (m.expires_at IS NULL OR m.expires_at > now())
       ORDER BY m.importance DESC, m.created_at DESC
       LIMIT $7`,
      [
        input.tenantId,
        input.memoryTypes?.length ? input.memoryTypes : null,
        input.workflowId ?? null,
        input.executionId ?? null,
        input.agentId ?? null,
        input.tags?.length ? input.tags : null,
        Math.max(input.limit * 10, 50)
      ]
    );
    return result.rows.map((row) => ({ memory: row.memory, embedding: row.embedding }));
  }
}
