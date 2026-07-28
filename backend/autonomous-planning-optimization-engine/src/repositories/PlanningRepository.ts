import type { Recommendation, RepairPlan, SimulationResult, WorkflowPlan } from "../types/workflow";
import { pool } from "./PostgresClient";

export class PlanningRepository {
  async initialize(): Promise<void> {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS autonomous_plans (
        plan_id TEXT PRIMARY KEY,
        workflow_id TEXT NOT NULL,
        score DOUBLE PRECISION NOT NULL,
        payload JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS optimization_recommendations (
        id TEXT PRIMARY KEY,
        workflow_id TEXT NOT NULL,
        type TEXT NOT NULL,
        severity TEXT NOT NULL,
        payload JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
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
    `);
  }

  async savePlan(plan: WorkflowPlan): Promise<void> {
    await pool.query(
      "INSERT INTO autonomous_plans(plan_id, workflow_id, score, payload) VALUES($1, $2, $3, $4) ON CONFLICT(plan_id) DO UPDATE SET score = EXCLUDED.score, payload = EXCLUDED.payload",
      [plan.planId, plan.workflowId, plan.score, plan]
    );
    await this.saveRecommendations(plan.recommendations);
  }

  async saveRecommendations(recommendations: Recommendation[]): Promise<void> {
    for (const recommendation of recommendations) {
      await pool.query(
        "INSERT INTO optimization_recommendations(id, workflow_id, type, severity, payload) VALUES($1, $2, $3, $4, $5) ON CONFLICT(id) DO UPDATE SET payload = EXCLUDED.payload",
        [recommendation.id, recommendation.workflowId, recommendation.type, recommendation.severity, recommendation]
      );
    }
  }

  async listRecommendations(workflowId: string): Promise<Recommendation[]> {
    const result = await pool.query("SELECT payload FROM optimization_recommendations WHERE workflow_id = $1 ORDER BY created_at DESC LIMIT 100", [workflowId]);
    return result.rows.map((row) => row.payload as Recommendation);
  }

  async saveSimulation(result: SimulationResult): Promise<void> {
    await pool.query("INSERT INTO planning_simulations(simulation_id, workflow_id, payload) VALUES($1, $2, $3)", [
      result.simulationId,
      result.workflowId,
      result
    ]);
  }

  async saveRepair(result: RepairPlan): Promise<void> {
    await pool.query("INSERT INTO workflow_repairs(repair_id, workflow_id, payload) VALUES($1, $2, $3)", [result.repairId, result.workflowId, result]);
  }

  async analytics(): Promise<Record<string, unknown>> {
    const result = await pool.query(`
      SELECT
        COUNT(*)::int AS total_plans,
        COALESCE(AVG(score), 0)::float AS average_score,
        COALESCE(AVG((payload->>'predictedLatencyMs')::float), 0)::float AS average_latency_ms,
        COALESCE(AVG((payload->>'predictedCost')::float), 0)::float AS average_cost
      FROM autonomous_plans
    `);
    const recs = await pool.query("SELECT type, severity, COUNT(*)::int AS count FROM optimization_recommendations GROUP BY type, severity ORDER BY count DESC");
    return { ...result.rows[0], recommendations: recs.rows };
  }
}
