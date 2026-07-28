CREATE TABLE IF NOT EXISTS collaboration_rooms (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, resource_type, resource_id)
);

CREATE TABLE IF NOT EXISTS collaboration_room_members (
  room_id TEXT NOT NULL REFERENCES collaboration_rooms(id) ON DELETE CASCADE,
  tenant_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  display_name TEXT,
  role TEXT NOT NULL DEFAULT 'editor',
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  left_at TIMESTAMPTZ,
  PRIMARY KEY (room_id, user_id)
);

CREATE TABLE IF NOT EXISTS collaboration_document_snapshots (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL REFERENCES collaboration_rooms(id) ON DELETE CASCADE,
  tenant_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  state BYTEA NOT NULL,
  state_vector BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (room_id, version)
);

CREATE TABLE IF NOT EXISTS collaboration_history (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL REFERENCES collaboration_rooms(id) ON DELETE CASCADE,
  tenant_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  y_update BYTEA,
  sequence BIGSERIAL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS collaboration_comments (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL REFERENCES collaboration_rooms(id) ON DELETE CASCADE,
  tenant_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  body TEXT NOT NULL,
  anchor JSONB NOT NULL DEFAULT '{}'::jsonb,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS collaboration_approvals (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL REFERENCES collaboration_rooms(id) ON DELETE CASCADE,
  tenant_id TEXT NOT NULL,
  requester_id TEXT NOT NULL,
  approver_id TEXT,
  status TEXT NOT NULL DEFAULT 'requested',
  subject JSONB NOT NULL DEFAULT '{}'::jsonb,
  decision_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS collaboration_replay_sessions (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL REFERENCES collaboration_rooms(id) ON DELETE CASCADE,
  tenant_id TEXT NOT NULL,
  from_sequence BIGINT,
  to_sequence BIGINT,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS collaboration_rooms_tenant_idx ON collaboration_rooms(tenant_id);
CREATE INDEX IF NOT EXISTS collaboration_history_room_sequence_idx ON collaboration_history(room_id, sequence);
CREATE INDEX IF NOT EXISTS collaboration_comments_room_idx ON collaboration_comments(room_id, created_at DESC);
CREATE INDEX IF NOT EXISTS collaboration_approvals_room_idx ON collaboration_approvals(room_id, status);
