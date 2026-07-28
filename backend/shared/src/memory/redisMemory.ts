import IORedis from 'ioredis';

const redis = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379');

export async function setContext(key: string, obj: any) {
  await redis.set(key, JSON.stringify(obj));
}

export async function getContext<T = any>(key: string): Promise<T | null> {
  const v = await redis.get(key);
  if (!v) return null;
  return JSON.parse(v) as T;
}

export async function appendMemory(key: string, item: any) {
  await redis.rpush(key, JSON.stringify(item));
}

export { redis };
