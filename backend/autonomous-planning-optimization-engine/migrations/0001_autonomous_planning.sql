CREATE TABLE IF NOT EXISTS autonomous_plans (
  plan_id TEXT PRIMARY KEY,
  workflow_id TEXT NOT NULL,
  score DOUBLE PRECISION NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_autonomous_plans_workflow_id ON autonomous_plans(workflow_id);

CREATE TABLE IF NOT EXISTS optimization_recommendations (
  id TEXT PRIMARY KEY,
  workflow_id TEXT NOT NULL,
  type TEXT NOT NULL,
  severity TEXT NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_optimization_recommendations_workflow_id ON optimization_recommendations(workflow_id);
CREATE INDEX IF NOT EXISTS idx_optimization_recommendations_type ON optimization_recommendations(type);

CREATE TABLE IF NOT EXISTS planning_simulations (
  simulation_id TEXT PRIMARY KEY,
  workflow_id TEXT NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workflow_repairs (
  repair_id TEXT PRIMARY KEY,
  workflow_id TEXT NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
