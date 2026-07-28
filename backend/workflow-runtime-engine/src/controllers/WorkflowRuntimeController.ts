import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { executeRequestSchema, resumeRequestSchema } from "../schemas/runtimeSchemas";
import type { WorkflowExecutionEngine } from "../runtime/WorkflowExecutionEngine";
import type { StateManager } from "../state/StateManager";
import type { ExecutionRepository } from "../repositories/ExecutionRepository";
import type { WorkflowQueue } from "../queues/WorkflowQueue";
import { RuntimeError } from "../utils/errors";
import { metrics } from "../plugins/metrics";
import { RuntimeGovernance } from "../governance/RuntimeGovernance";

const executionParamsSchema = z.object({
  executionId: z.string().min(1)
});

const idParamsSchema = z.object({
  id: z.string().min(1)
});

export class WorkflowRuntimeController {
  private readonly governance = new RuntimeGovernance();

  constructor(
    private readonly engine: WorkflowExecutionEngine,
    private readonly stateManager: StateManager,
    private readonly repository: ExecutionRepository,
    private readonly queue: WorkflowQueue
  ) {}

  register(app: FastifyInstance): void {
    app.post("/execute", { schema: { tags: ["workflow-runtime"], summary: "Execute a compiled workflow" } }, async (request, reply) => {
      const parsed = executeRequestSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new RuntimeError("Execute request validation failed.", "VALIDATION_ERROR", 400, { issues: parsed.error.issues });
      }

      this.assertHeaderTenant(request.headers["x-tenant-id"], parsed.data.tenantId);
      this.governance.authorizeStart(parsed.data);

      if (parsed.data.mode === "queued") {
        this.governance.recordStart(parsed.data.tenantId);
        const jobId = await this.queue.enqueue(parsed.data);
        metrics.executionsTotal.inc({ tenantId: parsed.data.tenantId, status: "queued" });
        reply.code(202);
        return { mode: "queued", jobId };
      }

      const execution = await this.engine.start(parsed.data);
      this.governance.recordStart(parsed.data.tenantId);
      metrics.executionsTotal.inc({ tenantId: parsed.data.tenantId, status: execution.status });
      reply.code(202);
      return execution;
    });

    app.post("/resume/:executionId", { schema: { tags: ["workflow-runtime"], summary: "Resume a waiting or failed workflow execution" } }, async (request) => {
      const params = executionParamsSchema.parse(request.params);
      const body = resumeRequestSchema.parse(request.body ?? {});
      const tenantId = this.requiredTenant(request.headers["x-tenant-id"]);
      this.governance.authorizeResume(await this.stateManager.getExecution(params.executionId), tenantId, body);
      const execution = await this.engine.resume(params.executionId, body);
      metrics.executionsTotal.inc({ tenantId, status: execution.status });
      return execution;
    });

    app.post("/cancel/:executionId", { schema: { tags: ["workflow-runtime"], summary: "Cancel a workflow execution" } }, async (request) => {
      const params = executionParamsSchema.parse(request.params);
      const tenantId = this.requiredTenant(request.headers["x-tenant-id"]);
      this.governance.authorizeCancel(await this.stateManager.getExecution(params.executionId), tenantId);
      const execution = await this.engine.cancel(params.executionId);
      this.governance.recordEnd(tenantId);
      metrics.executionsTotal.inc({ tenantId, status: "cancelled" });
      return execution;
    });

    app.get("/execution/:id", { schema: { tags: ["workflow-runtime"], summary: "Get workflow execution state" } }, async (request) => {
      const params = idParamsSchema.parse(request.params);
      const tenantId = this.requiredTenant(request.headers["x-tenant-id"]);
      const execution = await this.stateManager.getExecution(params.id);
      this.governance.authorizeRead(execution, tenantId);
      return execution;
    });

    app.get("/execution/:id/events", { schema: { tags: ["workflow-runtime"], summary: "Get workflow execution event history" } }, async (request) => {
      const params = idParamsSchema.parse(request.params);
      const tenantId = this.requiredTenant(request.headers["x-tenant-id"]);
      this.governance.authorizeRead(await this.stateManager.getExecution(params.id), tenantId);
      return { executionId: params.id, events: await this.repository.listEvents(params.id) };
    });
  }

  private requiredTenant(value: unknown) {
    const tenantId = String(value ?? "").trim();
    if (!tenantId) throw new RuntimeError("Missing x-tenant-id header.", "MISSING_TENANT", 400);
    return tenantId;
  }

  private assertHeaderTenant(value: unknown, bodyTenantId: string) {
    const headerTenantId = this.requiredTenant(value);
    if (headerTenantId !== bodyTenantId) throw new RuntimeError("Header tenant does not match request body tenant.", "TENANT_MISMATCH", 403);
  }
}
