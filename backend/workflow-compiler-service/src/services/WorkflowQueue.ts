import { Queue } from "bullmq";
import IORedis from "ioredis";
import { config } from "../config";
import type { ExecutableWorkflow } from "../types/workflow";
import logger from "../utils/logger";

export class WorkflowQueue {
  private readonly connection: IORedis;
  private readonly queue: Queue;

  constructor() {
    this.connection = new IORedis(config.REDIS_URL, { maxRetriesPerRequest: null });
    this.queue = new Queue(config.WORKFLOW_QUEUE_NAME, { connection: this.connection });
  }

  async enqueueCompiledWorkflow(workflow: ExecutableWorkflow): Promise<void> {
    await this.queue.add(
      "workflow.compiled",
      {
        workflowId: workflow.workflowId,
        version: workflow.version,
        ordering: workflow.execution.ordering,
        compiledAt: workflow.metadata.compiledAt
      },
      {
        attempts: 3,
        backoff: { type: "exponential", delay: 1000 },
        removeOnComplete: true,
        removeOnFail: 100
      }
    );
  }

  async ready(): Promise<void> {
    await this.connection.ping();
  }

  async close(): Promise<void> {
    await this.queue.close();
    await this.connection.quit().catch((error) => logger.warn({ error }, "Redis connection did not close cleanly"));
  }
}
