import Redis from "ioredis";
import { config } from "../config";

let redis: Redis | null = null;

export function getRedis() {
  if (!redis) redis = new Redis(config.REDIS_URL, { maxRetriesPerRequest: 2 });
  return redis;
}

export function createRedisSubscriber() {
  return new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });
}

export async function closeRedis() {
  if (!redis) return;
  await redis.quit();
  redis = null;
}
