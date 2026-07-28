import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";
import { config } from "../config";
import type { PlanRequest } from "../schemas/planningSchemas";
import type { PlanningEngine } from "../planning/PlanningEngine";
import type { PlanningRepository } from "../repositories/PlanningRepository";
import logger from "../utils/logger";

export class PlanningQueue {
  private readonly connection: IORedis;
  private readonly queue: Queue;
  private worker?: Worker;

  constructor(
    private readonly engine: PlanningEngine,
    private readonly repository: PlanningRepository,
    redisUrl = config.REDIS_URL
  ) {
    this.connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
    this.queue = new Queue(config.PLANNING_QUEUE, { connection: this.connection });
  }

  async enqueue(request: PlanRequest): Promise<string | undefined> {
    const job = await this.queue.add("workflow.plan", request, {
      attempts: 3,
      backoff: { type: "exponential", delay: 1000 },
      removeOnComplete: true,
      removeOnFail: 100
    });
    return job.id;
  }

  startWorker(): void {
    this.worker = new Worker(
      config.PLANNING_QUEUE,
      async (job) => {
        const request = job.data as PlanRequest;
        const plan = await this.engine.plan(request.workflow, request.agents, request.history);
        await this.repository.savePlan(plan);
        return plan;
      },
      { connection: this.connection }
    );
    this.worker.on("failed", (job, error) => logger.error({ jobId: job?.id, error }, "Planning job failed"));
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
