"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.contextFromRequest = contextFromRequest;
exports.assertRunOwnership = assertRunOwnership;
exports.requireTenantInContext = requireTenantInContext;
exports.requireOwnerInContext = requireOwnerInContext;
exports.hasAnyRole = hasAnyRole;
exports.assertRoles = assertRoles;
exports.attachAuthToJob = attachAuthToJob;
exports.assertJobAuth = assertJobAuth;
exports.assertResourceTenant = assertResourceTenant;
const prismaClient_1 = __importDefault(require("../db/prismaClient"));
/**
 * Extract execution context from an Express request using standard headers.
 */
function contextFromRequest(req) {
    const tenantId = req.header('x-tenant-id') || undefined;
    const ownerId = req.header('x-user-id') || undefined;
    const rolesHeader = req.header('x-user-roles') || '';
    const roles = rolesHeader ? rolesHeader.split(',').map((r) => r.trim()) : [];
    const correlationId = req.header('x-correlation-id') || req.header('x-request-id') || undefined;
    return { tenantId, ownerId, roles, correlationId, userId: ownerId };
}
async function assertRunOwnership(runId, ctx) {
    const run = await prismaClient_1.default.workflowRun.findUnique({ where: { id: runId } });
    if (!run)
        throw new Error('run_not_found');
    if (run.tenantId && ctx.tenantId && run.tenantId !== ctx.tenantId)
        throw new Error('tenant_mismatch');
    if (run.ownerId && ctx.ownerId && run.ownerId !== ctx.ownerId) {
        const roles = ctx.roles || [];
        if (!roles.includes('admin') && !roles.includes('manager') && !roles.includes('workflow-owner'))
            throw new Error('owner_mismatch');
    }
    return run;
}
function requireTenantInContext(ctx) {
    if (!ctx.tenantId)
        throw new Error('missing_tenant');
}
function requireOwnerInContext(ctx) {
    if (!ctx.ownerId)
        throw new Error('missing_owner');
}
function hasAnyRole(ctx, required) {
    if (!required || required.length === 0)
        return true;
    const roles = ctx.roles || [];
    return required.some((r) => roles.includes(r));
}
function assertRoles(ctx, required) {
    if (!hasAnyRole(ctx, required)) {
        throw new Error('insufficient_roles');
    }
}
/**
 * Attach tenant and user metadata to a job payload before enqueueing.
 */
function attachAuthToJob(jobData, ctx) {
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
function assertJobAuth(job) {
    const data = job?.data ?? job;
    const tenantId = data.tenantId;
    const ownerId = data.ownerId;
    const roles = data.roles || [];
    const correlationId = data.correlationId;
    if (!tenantId || !ownerId || !correlationId) {
        throw new Error('invalid_job_auth_context');
    }
    return { tenantId, ownerId, roles, correlationId, userId: ownerId };
}
/**
 * Assert resource tenant matches execution context
 */
function assertResourceTenant(resourceTenantId, ctx) {
    if (!resourceTenantId)
        return;
    if (!ctx.tenantId)
        throw new Error('missing_tenant');
    if (resourceTenantId !== ctx.tenantId)
        throw new Error('tenant_mismatch');
}
