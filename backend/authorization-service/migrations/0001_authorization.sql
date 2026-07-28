CREATE TABLE IF NOT EXISTS authz_roles (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  is_system BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, name)
);

CREATE TABLE IF NOT EXISTS authz_permissions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  resource TEXT NOT NULL,
  action TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'tenant',
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, resource, action, scope)
);

CREATE TABLE IF NOT EXISTS authz_role_permissions (
  role_id TEXT NOT NULL REFERENCES authz_roles(id) ON DELETE CASCADE,
  permission_id TEXT NOT NULL REFERENCES authz_permissions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS authz_role_inheritance (
  tenant_id TEXT NOT NULL,
  parent_role_id TEXT NOT NULL REFERENCES authz_roles(id) ON DELETE CASCADE,
  child_role_id TEXT NOT NULL REFERENCES authz_roles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (parent_role_id, child_role_id)
);

CREATE TABLE IF NOT EXISTS authz_subject_roles (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  subject_type TEXT NOT NULL DEFAULT 'user',
  role_id TEXT NOT NULL REFERENCES authz_roles(id) ON DELETE CASCADE,
  resource_type TEXT,
  resource_id TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, subject_id, subject_type, role_id, resource_type, resource_id)
);

CREATE TABLE IF NOT EXISTS authz_policies (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  name TEXT NOT NULL,
  effect TEXT NOT NULL CHECK (effect IN ('allow', 'deny')),
  priority INTEGER NOT NULL DEFAULT 100,
  resources TEXT[] NOT NULL,
  actions TEXT[] NOT NULL,
  subjects TEXT[] NOT NULL DEFAULT ARRAY['*']::TEXT[],
  conditions JSONB NOT NULL DEFAULT '{}'::jsonb,
  enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, name)
);

CREATE TABLE IF NOT EXISTS authz_resource_ownership (
  tenant_id TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  team_id TEXT,
  project_id TEXT,
  workflow_id TEXT,
  attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, resource_type, resource_id)
);

CREATE TABLE IF NOT EXISTS authz_team_memberships (
  tenant_id TEXT NOT NULL,
  team_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  subject_type TEXT NOT NULL DEFAULT 'user',
  role TEXT NOT NULL DEFAULT 'member',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, team_id, subject_id, subject_type)
);

CREATE TABLE IF NOT EXISTS authz_api_tokens (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  scopes TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  resource_constraints JSONB NOT NULL DEFAULT '{}'::jsonb,
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS authz_audit_trails (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  actor_id TEXT,
  actor_type TEXT,
  action TEXT NOT NULL,
  resource_type TEXT,
  resource_id TEXT,
  decision TEXT,
  reason TEXT,
  correlation_id TEXT,
  ip_address TEXT,
  user_agent TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS authz_roles_tenant_idx ON authz_roles(tenant_id);
CREATE INDEX IF NOT EXISTS authz_permissions_tenant_idx ON authz_permissions(tenant_id);
CREATE INDEX IF NOT EXISTS authz_subject_roles_subject_idx ON authz_subject_roles(tenant_id, subject_id, subject_type);
CREATE INDEX IF NOT EXISTS authz_policies_tenant_priority_idx ON authz_policies(tenant_id, enabled, priority);
CREATE INDEX IF NOT EXISTS authz_ownership_owner_idx ON authz_resource_ownership(tenant_id, owner_id);
CREATE INDEX IF NOT EXISTS authz_audit_tenant_created_idx ON authz_audit_trails(tenant_id, created_at DESC);
