import type { Pool } from "pg";
import type { EventAggregate, EventFilter, PlatformEvent } from "../types/event";
import { pool } from "./PostgresClient";

export class EventPersistence {
  constructor(private readonly db: Pool = pool) {}

  async initialize(): Promise<void> {
    await this.db.query(`
      CREATE TABLE IF NOT EXISTS platform_events (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        source TEXT NOT NULL,
        tenant_id TEXT NOT NULL,
        correlation_id TEXT NOT NULL,
        causation_id TEXT,
        subject TEXT,
        priority TEXT NOT NULL,
        payload JSONB NOT NULL,
        metadata JSONB NOT NULL,
        trace JSONB NOT NULL,
        sequence BIGSERIAL UNIQUE,
        stream_id TEXT,
        occurred_at TIMESTAMPTZ NOT NULL,
        received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS platform_event_audit (
        id BIGSERIAL PRIMARY KEY,
        event_id TEXT,
        action TEXT NOT NULL,
        tenant_id TEXT,
        actor TEXT,
        payload JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS platform_events_tenant_received_idx ON platform_events (tenant_id, received_at DESC);
      CREATE INDEX IF NOT EXISTS platform_events_correlation_idx ON platform_events (correlation_id, sequence ASC);
      CREATE INDEX IF NOT EXISTS platform_events_type_idx ON platform_events (type);
      CREATE INDEX IF NOT EXISTS platform_events_payload_idx ON platform_events USING GIN (payload);
    `);
  }

  async save(event: Omit<PlatformEvent, "sequence">): Promise<PlatformEvent> {
    const result = await this.db.query(
      `
        INSERT INTO platform_events (
          id, type, source, tenant_id, correlation_id, causation_id, subject, priority,
          payload, metadata, trace, stream_id, occurred_at, received_at
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
        RETURNING sequence
      `,
      [
        event.id,
        event.type,
        event.source,
        event.tenantId,
        event.correlationId,
        event.causationId ?? null,
        event.subject ?? null,
        event.priority,
        JSON.stringify(event.payload),
        JSON.stringify(event.metadata),
        JSON.stringify(event.trace),
        event.streamId ?? null,
        event.occurredAt,
        event.receivedAt
      ]
    );

    const saved = { ...event, sequence: Number(result.rows[0].sequence) };
    await this.audit("event.persisted", saved.id, saved.tenantId, { type: saved.type, correlationId: saved.correlationId });
    return saved;
  }

  async updateStreamId(eventId: string, streamId: string): Promise<void> {
    await this.db.query("UPDATE platform_events SET stream_id = $1 WHERE id = $2", [streamId, eventId]);
  }

  async getById(id: string, tenantId: string): Promise<PlatformEvent | undefined> {
    const result = await this.db.query(
      "SELECT * FROM platform_events WHERE id = $1 AND tenant_id = $2",
      [id, tenantId]
    );
    return result.rows[0] ? this.fromRow(result.rows[0]) : undefined;
  }

  async search(filter: EventFilter): Promise<PlatformEvent[]> {
    const clauses: string[] = [];
    const values: unknown[] = [];
    const add = (clause: string, value: unknown) => {
      values.push(value);
      clauses.push(clause.replace("?", `$${values.length}`));
    };

    if (filter.tenantId) add("tenant_id = ?", filter.tenantId);
    if (filter.type) add("type = ?", filter.type);
    if (filter.source) add("source = ?", filter.source);
    if (filter.correlationId) add("correlation_id = ?", filter.correlationId);
    if (filter.subject) add("subject = ?", filter.subject);
    if (filter.from) add("received_at >= ?", filter.from);
    if (filter.to) add("received_at <= ?", filter.to);
    values.push(filter.limit);

    const result = await this.db.query(
      `SELECT * FROM platform_events ${clauses.length ? `WHERE ${clauses.join(" AND ")}` : ""} ORDER BY sequence DESC LIMIT $${values.length}`,
      values
    );
    return result.rows.map((row) => this.fromRow(row));
  }

  async replay(correlationId: string, tenantId: string): Promise<PlatformEvent[]> {
    const result = await this.db.query(
      "SELECT * FROM platform_events WHERE correlation_id = $1 AND tenant_id = $2 ORDER BY sequence ASC",
      [correlationId, tenantId]
    );
    return result.rows.map((row) => this.fromRow(row));
  }

  async aggregate(tenantId: string): Promise<EventAggregate> {
    const result = await this.db.query("SELECT type, source, priority FROM platform_events WHERE tenant_id = $1", [tenantId]);
    const aggregate: EventAggregate = { tenantId, total: result.rowCount ?? 0, byType: {}, bySource: {}, byPriority: {} };
    for (const row of result.rows) {
      aggregate.byType[row.type] = (aggregate.byType[row.type] ?? 0) + 1;
      aggregate.bySource[row.source] = (aggregate.bySource[row.source] ?? 0) + 1;
      aggregate.byPriority[row.priority] = (aggregate.byPriority[row.priority] ?? 0) + 1;
    }
    return aggregate;
  }

  async audit(action: string, eventId: string | undefined, tenantId: string | undefined, payload: Record<string, unknown>): Promise<void> {
    await this.db.query(
      "INSERT INTO platform_event_audit (event_id, action, tenant_id, payload) VALUES ($1,$2,$3,$4)",
      [eventId ?? null, action, tenantId ?? null, JSON.stringify(payload)]
    );
  }

  private fromRow(row: Record<string, any>): PlatformEvent {
    return {
      id: row.id,
      type: row.type,
      source: row.source,
      tenantId: row.tenant_id,
      correlationId: row.correlation_id,
      causationId: row.causation_id ?? undefined,
      subject: row.subject ?? undefined,
      priority: row.priority,
      payload: row.payload,
      metadata: row.metadata,
      trace: row.trace,
      sequence: Number(row.sequence),
      streamId: row.stream_id ?? undefined,
      occurredAt: row.occurred_at.toISOString(),
      receivedAt: row.received_at.toISOString()
    };
  }
}
