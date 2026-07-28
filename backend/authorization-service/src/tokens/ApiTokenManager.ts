import crypto from "node:crypto";
import { pool } from "../repositories/PostgresClient";
import { id, sha256 } from "../utils/id";
import { AuditTrailService } from "../audit/AuditTrailService";

export class ApiTokenManager {
  static async create(input: {
    tenantId: string;
    subjectId: string;
    label: string;
    scopes: string[];
    resourceConstraints: Record<string, unknown>;
    expiresAt?: string;
    actorId?: string;
  }) {
    const token = `eawp_${crypto.randomBytes(32).toString("base64url")}`;
    const result = await pool.query(
      `INSERT INTO authz_api_tokens
       (id, tenant_id, subject_id, token_hash, label, scopes, resource_constraints, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)
       RETURNING id, tenant_id, subject_id, label, scopes, resource_constraints, expires_at, created_at`,
      [
        id("token"),
        input.tenantId,
        input.subjectId,
        sha256(token),
        input.label,
        input.scopes,
        JSON.stringify(input.resourceConstraints),
        input.expiresAt ?? null
      ]
    );
    await AuditTrailService.record({
      tenantId: input.tenantId,
      actorId: input.actorId,
      actorType: "user",
      action: "api_token.created",
      resourceType: "api_token",
      resourceId: result.rows[0].id
    });
    return { token, record: result.rows[0] };
  }

  static async authenticate(token: string) {
    const result = await pool.query(
      `SELECT id, tenant_id, subject_id, scopes, resource_constraints
       FROM authz_api_tokens
       WHERE token_hash = $1 AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > now())`,
      [sha256(token)]
    );
    const record = result.rows[0];
    if (!record) return null;
    await pool.query(`UPDATE authz_api_tokens SET last_used_at = now() WHERE id = $1`, [record.id]);
    return record;
  }
}
