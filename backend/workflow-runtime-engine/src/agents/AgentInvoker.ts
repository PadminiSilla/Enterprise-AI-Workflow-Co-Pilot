import { Queue } from "bullmq";
import IORedis from "ioredis";
import { config } from "../config";
import type { WorkflowExecution, WorkflowStep } from "../types/workflow";

export interface AgentInvocationResult {
  provider: "local" | "bullmq";
  output: Record<string, unknown>;
}

export class AgentInvoker {
  private readonly connection: IORedis;
  private readonly queue: Queue;

  constructor(redisUrl = config.REDIS_URL) {
    this.connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
    this.queue = new Queue(config.AGENT_INVOCATION_QUEUE, { connection: this.connection });
  }

  async invoke(step: WorkflowStep, execution: WorkflowExecution): Promise<AgentInvocationResult> {
    if (step.config.enqueue === true) {
      const job = await this.queue.add(
        "agent.invoke",
        {
          executionId: execution.executionId,
          workflowId: execution.workflowId,
          stepId: step.id,
          agent: step.config.agent ?? step.name,
          input: execution.context.input,
          variables: execution.context.variables,
          tenantId: execution.context.tenantId,
          ownerId: execution.context.ownerId,
          correlationId: execution.context.correlationId
        },
        {
          attempts: step.retryPolicy.maxAttempts,
          backoff: { type: step.retryPolicy.strategy, delay: step.retryPolicy.backoffMs },
          removeOnComplete: true,
          removeOnFail: 100
        }
      );

      return { provider: "bullmq", output: { queued: true, jobId: job.id } };
    }

    return {
      provider: "local",
      output: {
        agent: step.config.agent ?? step.name,
        result: step.config.mockOutput ?? `Executed ${step.name}`,
        correlationId: execution.context.correlationId
      }
    };
  }

  async close(): Promise<void> {
    await this.queue.close();
    await this.connection.quit();
  }
}
