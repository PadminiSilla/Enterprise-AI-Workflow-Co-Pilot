import { randomUUID } from "node:crypto";
import { Queue } from "bullmq";
import IORedis from "ioredis";
import { config } from "../config";
import type { AgentEvent } from "../types/agent";

export class AgentEventBus {
  private readonly redis: IORedis;
  private readonly queue: Queue;

  constructor(redisUrl = config.REDIS_URL) {
    this.redis = new IORedis(redisUrl, { maxRetriesPerRequest: null });
    this.queue = new Queue(config.AGENT_REGISTRY_QUEUE, { connection: this.redis });
  }

  async publish(event: Omit<AgentEvent, "id" | "timestamp">): Promise<AgentEvent> {
    const fullEvent: AgentEvent = {
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      ...event
    };

    await this.redis.publish("agent-registry:events", JSON.stringify(fullEvent));
    await this.queue.add("agent.registry.event", fullEvent, {
      attempts: 3,
      backoff: { type: "exponential", delay: 1000 },
      removeOnComplete: true,
      removeOnFail: 100
    });
    return fullEvent;
  }

  async ready(): Promise<void> {
    await this.redis.ping();
  }

  async close(): Promise<void> {
    await this.queue.close();
    await this.redis.quit();
  }
}
