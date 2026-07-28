import * as Y from "yjs";
import { config } from "../config";
import { pool } from "../repositories/PostgresClient";
import { id } from "../utils/id";

interface ManagedDocument {
  doc: Y.Doc;
  updateCount: number;
  version: number;
}

export class YjsDocumentManager {
  private docs = new Map<string, ManagedDocument>();

  async get(roomId: string, tenantId: string) {
    const existing = this.docs.get(roomId);
    if (existing) return existing.doc;

    const doc = new Y.Doc();
    const snapshot = await pool.query<{ state: Buffer; version: number }>(
      `SELECT state, version FROM collaboration_document_snapshots WHERE room_id = $1 ORDER BY version DESC LIMIT 1`,
      [roomId]
    );
    if (snapshot.rows[0]) Y.applyUpdate(doc, new Uint8Array(snapshot.rows[0].state));
    this.docs.set(roomId, { doc, updateCount: 0, version: snapshot.rows[0]?.version ?? 0 });

    doc.on("update", (update: Uint8Array) => {
      void this.maybeSnapshot(roomId, tenantId, update);
    });
    return doc;
  }

  encodeState(roomId: string) {
    const managed = this.docs.get(roomId);
    return managed ? Y.encodeStateAsUpdate(managed.doc) : new Uint8Array();
  }

  async applyUpdate(roomId: string, tenantId: string, update: Uint8Array) {
    const doc = await this.get(roomId, tenantId);
    Y.applyUpdate(doc, update);
  }

  private async maybeSnapshot(roomId: string, tenantId: string, _update: Uint8Array) {
    const managed = this.docs.get(roomId);
    if (!managed) return;
    managed.updateCount += 1;
    if (managed.updateCount < config.SNAPSHOT_INTERVAL_UPDATES) return;
    managed.updateCount = 0;
    managed.version += 1;

    const state = Y.encodeStateAsUpdate(managed.doc);
    const stateVector = Y.encodeStateVector(managed.doc);
    await pool.query(
      `INSERT INTO collaboration_document_snapshots (id, room_id, tenant_id, version, state, state_vector)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (room_id, version) DO NOTHING`,
      [id("snap"), roomId, tenantId, managed.version, Buffer.from(state), Buffer.from(stateVector)]
    );
  }
}
