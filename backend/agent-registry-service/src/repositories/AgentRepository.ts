import type { Pool } from "pg";
import type { AgentMetadata, AgentStatus } from "../types/agent";
import { pool } from "./PostgresClient";

export interface AgentFilters {
  tenantId: string;
  capability?: string;
  status?: string;
  kind?: string;
}

export class AgentRepository {
  constructor(private readonly db: Pool = pool) {}

  async initialize(): Promise<void> {
    await this.db.query(`
      CREATE TABLE IF NOT EXISTS agent_registry_agents (
        agent_id TEXT NOT NULL,
        tenant_id TEXT NOT NULL,
        name TEXT NOT NULL,
        kind TEXT NOT NULL,
        version TEXT NOT NULL,
        capabilities TEXT[] NOT NULL,
        status TEXT NOT NULL,
        health JSONB NOT NULL,
        cost_profile JSONB NOT NULL,
        performance_metrics JSONB NOT NULL,
        endpoint TEXT,
        region TEXT,
        metadata JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (agent_id, tenant_id)
      );

      CREATE TABLE IF NOT EXISTS agent_registry_events (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        agent_id TEXT,
        tenant_id TEXT,
        payload JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS agent_registry_capabilities_idx ON agent_registry_agents USING GIN (capabilities);
      CREATE INDEX IF NOT EXISTS agent_registry_tenant_status_idx ON agent_registry_agents (tenant_id, status);
    `);
  }

  async upsert(agent: AgentMetadata): Promise<AgentMetadata> {
    await this.db.query(
      `
        INSERT INTO agent_registry_agents (
          agent_id, tenant_id, name, kind, version, capabilities, status, health,
          cost_profile, performance_metrics, endpoint, region, metadata, created_at, updated_at
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
        ON CONFLICT (agent_id, tenant_id)
        DO UPDATE SET
          name = EXCLUDED.name,
          kind = EXCLUDED.kind,
          version = EXCLUDED.version,
          capabilities = EXCLUDED.capabilities,
          status = EXCLUDED.status,
          health = EXCLUDED.health,
          cost_profile = EXCLUDED.cost_profile,
          performance_metrics = EXCLUDED.performance_metrics,
          endpoint = EXCLUDED.endpoint,
          region = EXCLUDED.region,
          metadata = EXCLUDED.metadata,
          updated_at = EXCLUDED.updated_at
      `,
      [
        agent.agentId,
        agent.tenantId,
        agent.name,
        agent.kind,
        agent.version,
        agent.capabilities,
        agent.status,
        JSON.stringify(agent.health),
        JSON.stringify(agent.costProfile),
        JSON.stringify(agent.performanceMetrics),
        agent.endpoint ?? null,
        agent.region ?? null,
        JSON.stringify(agent.metadata),
        agent.createdAt,
        agent.updatedAt
      ]
    );

    return agent;
  }

  async findById(agentId: string, tenantId: string): Promise<AgentMetadata | undefined> {
    const result = await this.db.query("SELECT * FROM agent_registry_agents WHERE agent_id = $1 AND tenant_id = $2", [agentId, tenantId]);
    return result.rows[0] ? this.fromRow(result.rows[0]) : undefined;
  }

  async list(filters: AgentFilters): Promise<AgentMetadata[]> {
    const clauses: string[] = [];
    const values: unknown[] = [];
    const add = (clause: string, value: unknown) => {
      values.push(value);
      clauses.push(clause.replace("?", `$${values.length}`));
    };

    add("tenant_id = ?", filters.tenantId);
    if (filters.status) add("status = ?", filters.status);
    if (filters.kind) add("kind = ?", filters.kind);
    if (filters.capability) add("? = ANY(capabilities)", filters.capability);

    const query = `SELECT * FROM agent_registry_agents ${clauses.length ? `WHERE ${clauses.join(" AND ")}` : ""} ORDER BY updated_at DESC`;
    const result = await this.db.query(query, values);
    return result.rows.map((row) => this.fromRow(row));
  }

  async listActiveForHealthSweep(): Promise<AgentMetadata[]> {
    const result = await this.db.query("SELECT * FROM agent_registry_agents WHERE status = $1 ORDER BY updated_at DESC", ["active"]);
    return result.rows.map((row) => this.fromRow(row));
  }

  async updateStatus(agentId: string, tenantId: string, status: AgentStatus, updatedAt: string): Promise<void> {
    await this.db.query(
      "UPDATE agent_registry_agents SET status = $1, updated_at = $2 WHERE agent_id = $3 AND tenant_id = $4",
      [status, updatedAt, agentId, tenantId]
    );
  }

  async capabilities(tenantId: string): Promise<string[]> {
    const result = await this.db.query(
      "SELECT DISTINCT unnest(capabilities) AS capability FROM agent_registry_agents WHERE tenant_id = $1 ORDER BY capability",
      [tenantId]
    );
    return result.rows.map((row) => row.capability);
  }

  private fromRow(row: Record<string, any>): AgentMetadata {
    return {
      agentId: row.agent_id,
      tenantId: row.tenant_id,
      name: row.name,
      kind: row.kind,
      version: row.version,
      capabilities: row.capabilities,
      status: row.status,
      health: row.health,
      costProfile: row.cost_profile,
      performanceMetrics: row.performance_metrics,
      endpoint: row.endpoint ?? undefined,
      region: row.region ?? undefined,
      metadata: row.metadata,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString()
    };
  }
}
