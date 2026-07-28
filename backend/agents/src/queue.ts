import { Queue, Worker, type JobsOptions } from "bullmq";
import IORedis from "ioredis";
import type { AgentMessage } from "./types";

export type AgentJobPayload = {
  message: AgentMessage;
};

export function createQueueConnection(redisUrl: string) {
  return new IORedis(redisUrl, { maxRetriesPerRequest: null });
}

export function createAgentQueue(redisUrl: string) {
  return new Queue<AgentJobPayload>("agent-execution", {
    connection: createQueueConnection(redisUrl)
  });
}

export function enqueueAgentMessage(queue: Queue<AgentJobPayload>, message: AgentMessage, options: JobsOptions = {}) {
  return queue.add(message.to, { message }, {
    attempts: 3,
    backoff: { type: "exponential", delay: 1000 },
    removeOnComplete: 1000,
    removeOnFail: 5000,
    ...options
  });
}

export function createAgentWorker(
  redisUrl: string,
  handler: (payload: AgentJobPayload) => Promise<void>
) {
  return new Worker<AgentJobPayload>(
    "agent-execution",
    async (job) => handler(job.data),
    {
      connection: createQueueConnection(redisUrl),
      concurrency: 5
    }
  );
}
