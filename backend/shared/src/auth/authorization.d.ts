import type { Request } from 'express';
import type { WorkflowRun } from '@prisma/client';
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
export declare function contextFromRequest(req: Request): ExecutionContext;
export declare function assertRunOwnership(runId: string, ctx: ExecutionContext): Promise<WorkflowRun>;
export declare function requireTenantInContext(ctx: ExecutionContext): void;
export declare function requireOwnerInContext(ctx: ExecutionContext): void;
export declare function hasAnyRole(ctx: ExecutionContext, required: string[]): boolean;
export declare function assertRoles(ctx: ExecutionContext, required: string[]): void;
/**
 * Attach tenant and user metadata to a job payload before enqueueing.
 */
export declare function attachAuthToJob(jobData: any, ctx: ExecutionContext): any;
/**
 * Assert queue job context is valid and complete.
 */
export declare function assertJobAuth(job: any): ExecutionContext;
/**
 * Assert resource tenant matches execution context
 */
export declare function assertResourceTenant(resourceTenantId: string | null | undefined, ctx: ExecutionContext): void;
//# sourceMappingURL=authorization.d.ts.map