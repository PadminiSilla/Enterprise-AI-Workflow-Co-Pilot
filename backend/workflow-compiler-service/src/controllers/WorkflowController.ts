import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { compileRequestSchema } from "../schemas/workflowSchemas";
import { WorkflowCompilerService } from "../services/WorkflowCompilerService";
import { WorkflowCompilerError } from "../utils/errors";
import { metrics } from "../plugins/metrics";

const workflowParamsSchema = z.object({
  id: z.string().min(1)
});

export class WorkflowController {
  constructor(private readonly service: WorkflowCompilerService) {}

  register(app: FastifyInstance): void {
    app.post(
      "/compile",
      {
        schema: {
          tags: ["workflow-compiler"],
          summary: "Compile a visual graph into executable workflow JSON"
        }
      },
      async (request, reply) => {
        const parsed = compileRequestSchema.safeParse(request.body);
        if (!parsed.success) {
          metrics.compileTotal.inc({ status: "invalid" });
          throw new WorkflowCompilerError(
            "Compile request schema validation failed.",
            parsed.error.issues.map((issue) => ({
              code: "SCHEMA_VALIDATION_ERROR",
              message: issue.message,
              path: issue.path.join("."),
              severity: "error"
            })),
            400
          );
        }
        const headerTenantId = String(request.headers["x-tenant-id"] ?? "").trim();
        if (!headerTenantId) throw new WorkflowCompilerError("Missing x-tenant-id header.", [{ code: "MISSING_TENANT", message: "Tenant context is required.", severity: "error" }], 400);
        if (headerTenantId !== parsed.data.tenantId) throw new WorkflowCompilerError("Tenant mismatch.", [{ code: "TENANT_MISMATCH", message: "Header tenant does not match compile request tenant.", severity: "error" }], 403);

        const workflow = await this.service.compile(parsed.data);
        metrics.compileTotal.inc({ status: "success" });
        reply.code(201);
        return workflow;
      }
    );

    app.post(
      "/validate",
      {
        schema: {
          tags: ["workflow-compiler"],
          summary: "Validate graph schema, DAG rules, cycle detection, and execution ordering"
        }
      },
      async (request, reply) => {
        const result = this.service.validate(request.body);
        metrics.validateTotal.inc({ status: result.valid ? "valid" : "invalid" });
        reply.code(result.valid ? 200 : 422);
        return result;
      }
    );

    app.get(
      "/workflow/:id",
      {
        schema: {
          tags: ["workflow-compiler"],
          summary: "Fetch a previously compiled workflow by id"
        }
      },
      async (request, reply) => {
        const params = workflowParamsSchema.parse(request.params);
        const workflow = this.service.getWorkflow(params.id);
        if (!workflow) {
          reply.code(404);
          return {
            error: "WORKFLOW_NOT_FOUND",
            message: `Workflow '${params.id}' was not found.`
          };
        }
        return workflow;
      }
    );
  }
}
