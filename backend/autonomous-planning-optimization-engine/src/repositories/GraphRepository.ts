import neo4j, { type Driver } from "neo4j-driver";
import { config } from "../config";
import type { WorkflowDefinition } from "../types/workflow";

export class GraphRepository {
  private readonly driver: Driver;

  constructor() {
    this.driver = neo4j.driver(config.NEO4J_URI, neo4j.auth.basic(config.NEO4J_USERNAME, config.NEO4J_PASSWORD));
  }

  async upsertWorkflowGraph(workflow: WorkflowDefinition): Promise<void> {
    const session = this.driver.session();
    try {
      await session.executeWrite((tx) =>
        tx.run(
          `
          MERGE (w:Workflow {id: $workflowId})
          SET w.version = $version, w.updatedAt = datetime()
          WITH w
          UNWIND $steps AS step
          MERGE (s:WorkflowStep {id: step.id, workflowId: $workflowId})
          SET s.name = step.name, s.type = step.type, s.latency = step.estimatedLatencyMs, s.cost = step.estimatedCost
          MERGE (w)-[:HAS_STEP]->(s)
          WITH step
          UNWIND step.dependencies AS dependency
          MATCH (from:WorkflowStep {id: dependency, workflowId: $workflowId})
          MATCH (to:WorkflowStep {id: step.id, workflowId: $workflowId})
          MERGE (from)-[:PRECEDES]->(to)
          `,
          { workflowId: workflow.id, version: workflow.version ?? "latest", steps: workflow.steps.map((step) => ({ ...step, dependencies: step.dependencies ?? [] })) }
        )
      );
    } finally {
      await session.close();
    }
  }

  async analyzeWorkflowGraph(workflow: WorkflowDefinition): Promise<{ parallelizablePairs: string[][]; longestPath: string[] }> {
    await this.upsertWorkflowGraph(workflow);
    const session = this.driver.session();
    try {
      const result = await session.executeRead((tx) =>
        tx.run(
          `
          MATCH (:Workflow {id: $workflowId})-[:HAS_STEP]->(a:WorkflowStep)
          MATCH (:Workflow {id: $workflowId})-[:HAS_STEP]->(b:WorkflowStep)
          WHERE a.id < b.id
            AND NOT (a)-[:PRECEDES*1..]->(b)
            AND NOT (b)-[:PRECEDES*1..]->(a)
          RETURN collect([a.id, b.id])[0..20] AS pairs
          `,
          { workflowId: workflow.id }
        )
      );
      const pairs = (result.records[0]?.get("pairs") ?? []) as string[][];
      return { parallelizablePairs: pairs, longestPath: [] };
    } finally {
      await session.close();
    }
  }

  async close(): Promise<void> {
    await this.driver.close();
  }
}
