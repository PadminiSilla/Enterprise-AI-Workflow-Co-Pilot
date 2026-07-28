import { pool } from "../repositories/PostgresClient";
import type { MemoryRecord } from "../types";
import { id } from "../utils/id";

export class OptimizationEngine {
  async recommend(tenantId: string, memories: MemoryRecord[]) {
    const failures = memories.filter((memory) => /fail|error|timeout|retry|incident/i.test(`${memory.title} ${memory.content}`));
    if (failures.length < 2) return [];
    const result = await pool.query(
      `INSERT INTO ai_optimization_insights
       (id, tenant_id, scope_type, scope_id, recommendation_type, title, rationale, confidence, evidence_memory_ids)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *`,
      [
        id("opt"),
        tenantId,
        "workflow",
        failures[0].workflowId ?? null,
        "failure_pattern",
        "Repeated workflow failure pattern detected",
        `Detected ${failures.length} related failure memories. Review retries, timeouts, and integration health before the next execution.`,
        Math.min(0.95, 0.5 + failures.length * 0.08),
        failures.map((memory) => memory.id)
      ]
    );
    return result.rows;
  }
}
