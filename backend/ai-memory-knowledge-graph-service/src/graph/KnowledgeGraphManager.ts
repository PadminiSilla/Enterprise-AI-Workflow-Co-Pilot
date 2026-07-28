import { getNeo4jDriver } from "../repositories/Neo4jClient";
import { pool } from "../repositories/PostgresClient";
import { id } from "../utils/id";
import type { GraphRelationship, MemoryRecord } from "../types";

export class KnowledgeGraphManager {
  async upsertMemory(memory: MemoryRecord) {
    const session = getNeo4jDriver().session();
    try {
      await session.executeWrite((tx) =>
        tx.run(
          `MERGE (t:Tenant {id: $tenantId})
           MERGE (m:Memory {id: $id})
           SET m.tenantId = $tenantId, m.memoryType = $memoryType, m.title = $title,
               m.workflowId = $workflowId, m.executionId = $executionId, m.agentId = $agentId,
               m.updatedAt = datetime()
           MERGE (t)-[:OWNS_MEMORY]->(m)
           FOREACH (_ IN CASE WHEN $workflowId IS NULL THEN [] ELSE [1] END |
             MERGE (w:Workflow {id: $workflowId, tenantId: $tenantId})
             MERGE (m)-[:ABOUT_WORKFLOW]->(w)
           )
           FOREACH (_ IN CASE WHEN $executionId IS NULL THEN [] ELSE [1] END |
             MERGE (e:Execution {id: $executionId, tenantId: $tenantId})
             MERGE (m)-[:ABOUT_EXECUTION]->(e)
           )
           FOREACH (_ IN CASE WHEN $agentId IS NULL THEN [] ELSE [1] END |
             MERGE (a:Agent {id: $agentId, tenantId: $tenantId})
             MERGE (m)-[:ABOUT_AGENT]->(a)
           )`,
          memory
        )
      );
    } finally {
      await session.close();
    }
  }

  async connect(input: { tenantId: string; sourceMemoryId: string; targetMemoryId: string; relationshipType: string; weight: number; evidence: Record<string, unknown> }) {
    const relationshipId = id("rel");
    const result = await pool.query<GraphRelationship>(
      `INSERT INTO ai_memory_relationships (id, tenant_id, source_memory_id, target_memory_id, relationship_type, weight, evidence)
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)
       ON CONFLICT (tenant_id, source_memory_id, target_memory_id, relationship_type)
       DO UPDATE SET weight = EXCLUDED.weight, evidence = EXCLUDED.evidence
       RETURNING id, tenant_id AS "tenantId", source_memory_id AS "sourceMemoryId",
        target_memory_id AS "targetMemoryId", relationship_type AS "relationshipType", weight, evidence`,
      [relationshipId, input.tenantId, input.sourceMemoryId, input.targetMemoryId, input.relationshipType, input.weight, JSON.stringify(input.evidence)]
    );

    const session = getNeo4jDriver().session();
    try {
      await session.executeWrite((tx) =>
        tx.run(
          `MATCH (source:Memory {id: $sourceMemoryId, tenantId: $tenantId})
           MATCH (target:Memory {id: $targetMemoryId, tenantId: $tenantId})
           MERGE (source)-[r:RELATED_TO {type: $relationshipType}]->(target)
           SET r.weight = $weight, r.evidence = $evidence`,
          { ...input, evidence: JSON.stringify(input.evidence) }
        )
      );
    } finally {
      await session.close();
    }
    return result.rows[0];
  }

  async relationships(input: { tenantId: string; memoryId?: string; relationshipType?: string }) {
    const result = await pool.query<GraphRelationship>(
      `SELECT id, tenant_id AS "tenantId", source_memory_id AS "sourceMemoryId",
        target_memory_id AS "targetMemoryId", relationship_type AS "relationshipType", weight, evidence
       FROM ai_memory_relationships
       WHERE tenant_id = $1
         AND ($2::text IS NULL OR source_memory_id = $2 OR target_memory_id = $2)
         AND ($3::text IS NULL OR relationship_type = $3)
       ORDER BY weight DESC, created_at DESC
       LIMIT 250`,
      [input.tenantId, input.memoryId ?? null, input.relationshipType ?? null]
    );
    return result.rows;
  }
}
