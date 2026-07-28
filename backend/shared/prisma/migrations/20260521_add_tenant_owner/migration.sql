-- Migration: add tenantId and ownerId to WorkflowRun

ALTER TABLE "WorkflowRun" ADD COLUMN IF NOT EXISTS "tenantId" TEXT;
ALTER TABLE "WorkflowRun" ADD COLUMN IF NOT EXISTS "ownerId" TEXT;
