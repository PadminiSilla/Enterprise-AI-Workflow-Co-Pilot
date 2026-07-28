import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { metrics } from "../plugins/metrics";
import type { PlanningEngine } from "../planning/PlanningEngine";
import type { WorkflowOptimizer } from "../optimization/WorkflowOptimizer";
import type { SimulationEngine } from "../simulation/SimulationEngine";
import type { SelfHealingCoordinator } from "../repair/SelfHealingCoordinator";
import type { RecommendationEngine } from "../recommendations/RecommendationEngine";
import type { PlanningRepository } from "../repositories/PlanningRepository";
import type { RedisCache } from "../repositories/RedisCache";
import type { PlanningQueue } from "../queues/PlanningQueue";
import { ReinforcementLearningHook } from "../plugins/ReinforcementLearningHook";
import { optimizeRequestSchema, planRequestSchema, repairRequestSchema, simulateRequestSchema } from "../schemas/planningSchemas";
import { PlanningError } from "../utils/errors";

const workflowParamsSchema = z.object({ workflowId: z.string().min(1) });

export class PlanningController {
  constructor(
    private readonly planningEngine: PlanningEngine,
    private readonly optimizer: WorkflowOptimizer,
    private readonly simulator: SimulationEngine,
    private readonly repairCoordinator: SelfHealingCoordinator,
    private readonly recommendationEngine: RecommendationEngine,
    private readonly repository: PlanningRepository,
    private readonly cache: RedisCache,
    private readonly queue: PlanningQueue,
    private readonly rlHook = new ReinforcementLearningHook()
  ) {}

  register(app: FastifyInstance): void {
    app.post("/plan", { schema: { tags: ["planning"], summary: "Create a dynamic execution plan" } }, async (request, reply) => {
      const parsed = planRequestSchema.safeParse(request.body);
      if (!parsed.success) throw new PlanningError("Plan request validation failed.", "VALIDATION_ERROR", 400, { issues: parsed.error.issues });

      if (parsed.data.mode === "queued") {
        const jobId = await this.queue.enqueue(parsed.data);
        metrics.plansTotal.inc({ mode: "queued" });
        reply.code(202);
        return { mode: "queued", jobId };
      }

      const cacheKey = `plan:${parsed.data.workflow.id}:${JSON.stringify(parsed.data.workflow).length}:${parsed.data.history.length}`;
      const cached = await this.cache.getJson<Awaited<ReturnType<PlanningEngine["plan"]>>>(cacheKey);
      if (cached) return { ...cached, rewardSignal: this.rlHook.buildRewardSignal(cached) };

      const plan = await this.planningEngine.plan(parsed.data.workflow, parsed.data.agents, parsed.data.history);
      await this.repository.savePlan(plan);
      await this.cache.setJson(cacheKey, plan, 120);
      metrics.plansTotal.inc({ mode: "sync" });
      reply.code(201);
      return { ...plan, rewardSignal: this.rlHook.buildRewardSignal(plan) };
    });

    app.post("/optimize", { schema: { tags: ["optimization"], summary: "Optimize workflow execution strategy" } }, async (request, reply) => {
      const parsed = optimizeRequestSchema.safeParse(request.body);
      if (!parsed.success) throw new PlanningError("Optimize request validation failed.", "VALIDATION_ERROR", 400, { issues: parsed.error.issues });
      const plan = this.optimizer.optimize(parsed.data.workflow, parsed.data.agents, parsed.data.history);
      await this.repository.savePlan(plan);
      reply.code(201);
      return { ...plan, goals: parsed.data.goals, rewardSignal: this.rlHook.buildRewardSignal(plan) };
    });

    app.post("/simulate", { schema: { tags: ["simulation"], summary: "Run planning simulation" } }, async (request, reply) => {
      const parsed = simulateRequestSchema.safeParse(request.body);
      if (!parsed.success) throw new PlanningError("Simulation request validation failed.", "VALIDATION_ERROR", 400, { issues: parsed.error.issues });
      const plan = await this.planningEngine.plan(parsed.data.workflow, parsed.data.agents, parsed.data.history);
      const simulation = this.simulator.simulate(plan, parsed.data.iterations);
      await this.repository.saveSimulation(simulation);
      metrics.simulationsTotal.inc({ workflow_id: simulation.workflowId });
      reply.code(201);
      return { plan, simulation };
    });

    app.post("/repair", { schema: { tags: ["repair"], summary: "Generate autonomous workflow repair plan" } }, async (request, reply) => {
      const parsed = repairRequestSchema.safeParse(request.body);
      if (!parsed.success) throw new PlanningError("Repair request validation failed.", "VALIDATION_ERROR", 400, { issues: parsed.error.issues });
      const repair = this.repairCoordinator.repair(parsed.data);
      await this.repository.saveRepair(repair);
      metrics.repairsTotal.inc({ workflow_id: repair.workflowId });
      reply.code(201);
      return repair;
    });

    app.get("/recommendations/:workflowId", { schema: { tags: ["recommendations"], summary: "List workflow optimization recommendations" } }, async (request) => {
      const params = workflowParamsSchema.parse(request.params);
      return { workflowId: params.workflowId, recommendations: await this.recommendationEngine.list(params.workflowId) };
    });

    app.get("/analytics/optimization", { schema: { tags: ["optimization"], summary: "Get optimization analytics" } }, async () => ({
      generatedAt: new Date().toISOString(),
      analytics: await this.repository.analytics()
    }));
  }
}
