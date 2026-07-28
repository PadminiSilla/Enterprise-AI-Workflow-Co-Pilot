import prisma from '../db/prismaClient';
import type { Request } from 'express';

export interface ExecutionContext {
  tenantId?: string | null;
  ownerId?: string | null;
  roles?: string[];
  correlationId?: string | null;
  userId?: string | null;
}

/**
 * Extract execution context from an Express request using standard headers.
 */
export function contextFromRequest(req: Request): ExecutionContext {
  const tenantId = req.header('x-tenant-id') || undefined;
  const ownerId = req.header('x-user-id') || undefined;
  const rolesHeader = req.header('x-user-roles') || '';
  const roles = rolesHeader ? rolesHeader.split(',').map((r) => r.trim()) : [];
  const correlationId = req.header('x-correlation-id') || req.header('x-request-id') || undefined;
  return { tenantId, ownerId, roles, correlationId, userId: ownerId };
}

export type WorkflowRunRecord = {
  id: string;
  tenantId?: string | null;
  ownerId?: string | null;
};

export async function assertRunOwnership(runId: string, ctx: ExecutionContext): Promise<WorkflowRunRecord> {
  const run = await (prisma as any).workflowRun.findUnique({ where: { id: runId } }) as WorkflowRunRecord | null;
  if (!run) throw new Error('run_not_found');
  if (run.tenantId && ctx.tenantId && run.tenantId !== ctx.tenantId) throw new Error('tenant_mismatch');
  if (run.ownerId && ctx.ownerId && run.ownerId !== ctx.ownerId) {
    const roles = ctx.roles || [];
    if (!roles.includes('admin') && !roles.includes('manager') && !roles.includes('workflow-owner')) throw new Error('owner_mismatch');
  }
  return run;
}

export function requireTenantInContext(ctx: ExecutionContext) {
  if (!ctx.tenantId) throw new Error('missing_tenant');
}

export function requireOwnerInContext(ctx: ExecutionContext) {
  if (!ctx.ownerId) throw new Error('missing_owner');
}

export function hasAnyRole(ctx: ExecutionContext, required: string[]) {
  if (!required || required.length === 0) return true;
  const roles = ctx.roles || [];
  return required.some((r) => roles.includes(r));
}

export function assertRoles(ctx: ExecutionContext, required: string[]) {
  if (!hasAnyRole(ctx, required)) {
    throw new Error('insufficient_roles');
  }
}

/**
 * Attach tenant and user metadata to a job payload before enqueueing.
 */
export function attachAuthToJob(jobData: any, ctx: ExecutionContext) {
  return Object.assign({}, jobData, {
    tenantId: ctx.tenantId,
    ownerId: ctx.userId || ctx.ownerId,
    roles: ctx.roles,
    correlationId: ctx.correlationId
  });
}

/**
 * Assert queue job context is valid and complete.
 */
export function assertJobAuth(job: any) {
  const data = job?.data ?? job;
  const tenantId = data.tenantId;
  const ownerId = data.ownerId;
  const roles = data.roles || [];
  const correlationId = data.correlationId;
  if (!tenantId || !ownerId || !correlationId) {
    throw new Error('invalid_job_auth_context');
  }
  return { tenantId, ownerId, roles, correlationId, userId: ownerId } as ExecutionContext;
}

/**
 * Assert resource tenant matches execution context
 */
export function assertResourceTenant(resourceTenantId: string | null | undefined, ctx: ExecutionContext) {
  if (!resourceTenantId) return;
  if (!ctx.tenantId) throw new Error('missing_tenant');
  if (resourceTenantId !== ctx.tenantId) throw new Error('tenant_mismatch');
}
