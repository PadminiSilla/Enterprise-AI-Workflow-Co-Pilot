import Redis from "ioredis";
import { config } from "../config";

type CacheRecord = {
  expiresAt: number;
  value: unknown;
};

export class CrossServiceCache {
  private readonly memory = new Map<string, CacheRecord>();
  private readonly redis?: Redis;

  constructor(options: { redis?: Redis; disabled?: boolean } = {}) {
    if (options.redis) this.redis = options.redis;
    else if (!options.disabled && config.NODE_ENV !== "test") this.redis = new Redis(config.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 });
  }

  async get<T>(key: string): Promise<T | undefined> {
    const memoryHit = this.memory.get(key);
    if (memoryHit && memoryHit.expiresAt > Date.now()) return memoryHit.value as T;
    if (!this.redis) return undefined;
    try {
      if (this.redis.status === "wait") await this.redis.connect();
      const payload = await this.redis.get(key);
      return payload ? (JSON.parse(payload) as T) : undefined;
    } catch {
      return undefined;
    }
  }

  async set<T>(key: string, value: T, ttlSeconds = 30): Promise<T> {
    this.memory.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
    if (this.redis) {
      try {
        if (this.redis.status === "wait") await this.redis.connect();
        await this.redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
      } catch {
        // Memory cache remains the fallback.
      }
    }
    return value;
  }

  async getOrSet<T>(key: string, producer: () => Promise<T>, ttlSeconds = 30): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== undefined) return cached;
    return this.set(key, await producer(), ttlSeconds);
  }

  async close() {
    if (this.redis && this.redis.status !== "end") await this.redis.quit();
  }
}
