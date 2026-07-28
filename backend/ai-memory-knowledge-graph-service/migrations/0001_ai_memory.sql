CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS ai_memories (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  memory_type TEXT NOT NULL,
  subject_type TEXT,
  subject_id TEXT,
  workflow_id TEXT,
  execution_id TEXT,
  agent_id TEXT,
  collaboration_room_id TEXT,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  summary TEXT,
  importance DOUBLE PRECISION NOT NULL DEFAULT 0.5,
  confidence DOUBLE PRECISION NOT NULL DEFAULT 0.8,
  tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  source TEXT NOT NULL DEFAULT 'api',
  expires_at TIMESTAMPTZ,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_memory_embeddings (
  memory_id TEXT PRIMARY KEY REFERENCES ai_memories(id) ON DELETE CASCADE,
  tenant_id TEXT NOT NULL,
  dimensions INTEGER NOT NULL,
  embedding DOUBLE PRECISION[] NOT NULL,
  model TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_memory_relationships (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  source_memory_id TEXT NOT NULL,
  target_memory_id TEXT NOT NULL,
  relationship_type TEXT NOT NULL,
  weight DOUBLE PRECISION NOT NULL DEFAULT 1,
  evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, source_memory_id, target_memory_id, relationship_type)
);

CREATE TABLE IF NOT EXISTS ai_memory_access_log (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  actor_id TEXT,
  action TEXT NOT NULL,
  memory_id TEXT,
  query TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_optimization_insights (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  scope_type TEXT NOT NULL,
  scope_id TEXT,
  recommendation_type TEXT NOT NULL,
  title TEXT NOT NULL,
  rationale TEXT NOT NULL,
  confidence DOUBLE PRECISION NOT NULL,
  evidence_memory_ids TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ai_memories_tenant_type_idx ON ai_memories(tenant_id, memory_type);
CREATE INDEX IF NOT EXISTS ai_memories_workflow_idx ON ai_memories(tenant_id, workflow_id);
CREATE INDEX IF NOT EXISTS ai_memories_execution_idx ON ai_memories(tenant_id, execution_id);
CREATE INDEX IF NOT EXISTS ai_memories_agent_idx ON ai_memories(tenant_id, agent_id);
CREATE INDEX IF NOT EXISTS ai_memories_tags_idx ON ai_memories USING gin(tags);
CREATE INDEX IF NOT EXISTS ai_memories_metadata_idx ON ai_memories USING gin(metadata);
CREATE INDEX IF NOT EXISTS ai_memory_embeddings_tenant_idx ON ai_memory_embeddings(tenant_id);
CREATE INDEX IF NOT EXISTS ai_memory_relationships_tenant_idx ON ai_memory_relationships(tenant_id, source_memory_id);
CREATE INDEX IF NOT EXISTS ai_memory_access_log_tenant_idx ON ai_memory_access_log(tenant_id, created_at DESC);
