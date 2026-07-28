import { randomUUID } from "node:crypto";
import type { Recommendation } from "../types/workflow";

export function createRecommendation(
  workflowId: string,
  type: Recommendation["type"],
  severity: Recommendation["severity"],
  title: string,
  description: string,
  expectedImpact: Recommendation["expectedImpact"],
  evidence: Record<string, unknown>
): Recommendation {
  return {
    id: randomUUID(),
    workflowId,
    type,
    severity,
    title,
    description,
    expectedImpact,
    evidence,
    createdAt: new Date().toISOString()
  };
}
