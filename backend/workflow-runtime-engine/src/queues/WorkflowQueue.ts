import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";
import { config } from "../config";
import type { ExecuteRequest } from "../schemas/runtimeSchemas";
import type { WorkflowExecutionEngine } from "../runtime/WorkflowExecutionEngine";
import logger from "../utils/logger";

export class WorkflowQueue {
  private readonly connection: IORedis;
  private readonly queue: Queue;
  private worker?: Worker;

  constructor(private readonly engine: WorkflowExecutionEngine, redisUrl = config.REDIS_URL) {
    this.connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
    this.queue = new Queue(config.WORKFLOW_EXECUTION_QUEUE, { connection: this.connection });
  }

  async enqueue(request: ExecuteRequest): Promise<string | undefined> {
    const job = await this.queue.add("workflow.execute", request, {
      attempts: 1,
      removeOnComplete: true,
      removeOnFail: 100
    });
    return job.id;
  }

  startWorker(): void {
    this.worker = new Worker(
      config.WORKFLOW_EXECUTION_QUEUE,
      async (job) => {
        await this.engine.start(job.data as ExecuteRequest);
      },
      { connection: this.connection }
    );

    this.worker.on("failed", (job, error) => logger.error({ jobId: job?.id, error }, "Workflow execution job failed"));
  }

  async ready(): Promise<void> {
    await this.connection.ping();
  }

  async close(): Promise<void> {
    await this.worker?.close();
    await this.queue.close();
    await this.connection.quit();
  }
}
