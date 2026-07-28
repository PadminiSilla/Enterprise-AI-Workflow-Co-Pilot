import type { PlanningRepository } from "../repositories/PlanningRepository";
import type { Recommendation, WorkflowPlan } from "../types/workflow";

export class RecommendationEngine {
  constructor(private readonly repository: PlanningRepository) {}

  async persist(plan: WorkflowPlan): Promise<void> {
    await this.repository.saveRecommendations(plan.recommendations);
  }

  async list(workflowId: string): Promise<Recommendation[]> {
    return this.repository.listRecommendations(workflowId);
  }
}
