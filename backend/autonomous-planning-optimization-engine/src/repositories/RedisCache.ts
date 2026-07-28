import IORedis from "ioredis";
import { config } from "../config";

export class RedisCache {
  private readonly client: IORedis;

  constructor(redisUrl = config.REDIS_URL) {
    this.client = new IORedis(redisUrl, { maxRetriesPerRequest: null });
  }

  async getJson<T>(key: string): Promise<T | undefined> {
    const value = await this.client.get(key);
    return value ? (JSON.parse(value) as T) : undefined;
  }

  async setJson(key: string, value: unknown, ttlSeconds = 300): Promise<void> {
    await this.client.set(key, JSON.stringify(value), "EX", ttlSeconds);
  }

  async ready(): Promise<void> {
    await this.client.ping();
  }

  async close(): Promise<void> {
    await this.client.quit();
  }
}
