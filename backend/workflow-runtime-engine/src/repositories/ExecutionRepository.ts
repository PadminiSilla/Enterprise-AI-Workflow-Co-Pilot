import type { Pool } from "pg";
import { randomUUID } from "node:crypto";
import type { WorkflowEvent, WorkflowExecution } from "../types/workflow";
import { pool } from "./PostgresClient";

export class ExecutionRepository {
  constructor(private readonly db: Pool = pool) {}

  async initialize(): Promise<void> {
    await this.db.query(`
      CREATE TABLE IF NOT EXISTS workflow_runtime_executions (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL DEFAULT 'migration-required',
        workflow_id TEXT NOT NULL,
        workflow_version TEXT NOT NULL,
        status TEXT NOT NULL,
        state JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS workflow_runtime_events (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL DEFAULT 'migration-required',
        execution_id TEXT NOT NULL REFERENCES workflow_runtime_executions(id) ON DELETE CASCADE,
        workflow_id TEXT NOT NULL,
        type TEXT NOT NULL,
        step_id TEXT,
        payload JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS workflow_runtime_events_execution_idx
        ON workflow_runtime_events(execution_id, created_at);
      CREATE INDEX IF NOT EXISTS workflow_runtime_executions_tenant_idx
        ON workflow_runtime_executions(tenant_id, updated_at DESC);
      CREATE INDEX IF NOT EXISTS workflow_runtime_events_tenant_idx
        ON workflow_runtime_events(tenant_id, execution_id, created_at);
    `);
  }

  async saveExecution(execution: WorkflowExecution): Promise<void> {
    await this.db.query(
      `
        INSERT INTO workflow_runtime_executions (id, tenant_id, workflow_id, workflow_version, status, state, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (id)
        DO UPDATE SET status = EXCLUDED.status, state = EXCLUDED.state, updated_at = EXCLUDED.updated_at
      `,
      [
        execution.executionId,
        execution.context.tenantId,
        execution.workflowId,
        execution.workflowVersion,
        execution.status,
        JSON.stringify(execution),
        execution.createdAt,
        execution.updatedAt
      ]
    );
  }

  async getExecution(id: string): Promise<WorkflowExecution | undefined> {
    const result = await this.db.query("SELECT state FROM workflow_runtime_executions WHERE id = $1", [id]);
    return result.rows[0]?.state as WorkflowExecution | undefined;
  }

  async appendEvent(event: Omit<WorkflowEvent, "id" | "timestamp"> & { timestamp?: string }): Promise<WorkflowEvent> {
    const fullEvent: WorkflowEvent = {
      id: randomUUID(),
      timestamp: event.timestamp ?? new Date().toISOString(),
      ...event
    };

    await this.db.query(
      `
        INSERT INTO workflow_runtime_events (id, tenant_id, execution_id, workflow_id, type, step_id, payload, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `,
      [
        fullEvent.id,
        fullEvent.tenantId,
        fullEvent.executionId,
        fullEvent.workflowId,
        fullEvent.type,
        fullEvent.stepId ?? null,
        JSON.stringify(fullEvent.payload),
        fullEvent.timestamp
      ]
    );

    return fullEvent;
  }

  async listEvents(executionId: string): Promise<WorkflowEvent[]> {
    const result = await this.db.query(
      `
        SELECT id, tenant_id, execution_id, workflow_id, type, step_id, payload, created_at
        FROM workflow_runtime_events
        WHERE execution_id = $1
        ORDER BY created_at ASC
      `,
      [executionId]
    );

    return result.rows.map((row) => ({
      id: row.id,
      tenantId: row.tenant_id,
      executionId: row.execution_id,
      workflowId: row.workflow_id,
      type: row.type,
      stepId: row.step_id ?? undefined,
      payload: row.payload,
      timestamp: row.created_at.toISOString()
    }));
  }
}
