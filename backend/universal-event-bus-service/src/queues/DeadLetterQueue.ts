import { Queue } from "bullmq";
import IORedis from "ioredis";
import { config } from "../config";
import type { PlatformEvent } from "../types/event";

export class DeadLetterQueue {
  private readonly connection: IORedis;
  private readonly queue: Queue;

  constructor(redisUrl = config.REDIS_URL) {
    this.connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
    this.queue = new Queue(config.EVENT_DLQ_NAME, { connection: this.connection });
  }

  async push(event: PlatformEvent, error: unknown): Promise<void> {
    await this.queue.add(
      "event.dead-lettered",
      {
        event,
        error: error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : { message: String(error) }
      },
      { attempts: 1, removeOnComplete: false, removeOnFail: false }
    );
  }

  async close(): Promise<void> {
    await this.queue.close();
    await this.connection.quit();
  }
}
