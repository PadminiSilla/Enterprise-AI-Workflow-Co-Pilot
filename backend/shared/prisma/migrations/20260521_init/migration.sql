-- Migration: create workflow persistence tables

CREATE TABLE IF NOT EXISTS "WorkflowRun" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "workflowId" TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  input JSONB NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "WorkflowStep" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "runId" uuid NOT NULL,
  name TEXT NOT NULL,
  agent TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  attempt INT NOT NULL DEFAULT 0,
  "startedAt" TIMESTAMPTZ,
  "finishedAt" TIMESTAMPTZ,
  output JSONB,
  CONSTRAINT fk_run FOREIGN KEY ("runId") REFERENCES "WorkflowRun"(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "AgentExecutionLog" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "runId" uuid NOT NULL,
  "stepId" uuid,
  agent TEXT NOT NULL,
  status TEXT NOT NULL,
  message TEXT,
  meta JSONB,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_run_log FOREIGN KEY ("runId") REFERENCES "WorkflowRun"(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "AuditLog" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event TEXT NOT NULL,
  payload JSONB NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_workflowrun_status ON "WorkflowRun" (status);
CREATE INDEX IF NOT EXISTS idx_workflowstep_runId ON "WorkflowStep" ("runId");
CREATE INDEX IF NOT EXISTS idx_agentexecutionlog_runId ON "AgentExecutionLog" ("runId");
