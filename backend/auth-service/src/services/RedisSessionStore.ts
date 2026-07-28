import { createClient, type RedisClientType } from 'redis';
import crypto from 'node:crypto';
import { config } from '../config';
import logger from '../utils/logger';

let client: RedisClientType | null = null;

export async function getRedisClient(): Promise<RedisClientType> {
  if (client) return client;
  client = createClient({ url: config.REDIS_URL });
  client.on('error', (err) => logger.error({ err }, 'Redis error'));
  client.on('connect', () => logger.info('Redis connected'));
  await client.connect();
  return client;
}

export async function closeRedisClient(): Promise<void> {
  if (!client) return;
  try {
    await client.quit();
  } catch (err) {
    logger.warn({ err }, 'Error closing Redis client');
  }
  client = null;
}

function sha256(input: string) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export async function revokeRefreshToken(token: string, ttlSeconds = 60 * 60 * 24 * 30) {
  const redis = await getRedisClient();
  const h = sha256(token);
  await redis.set(`revoked:refresh:${h}`, '1', { EX: ttlSeconds });
}

export async function isRefreshTokenRevoked(token: string): Promise<boolean> {
  const redis = await getRedisClient();
  const h = sha256(token);
  const v = await redis.get(`revoked:refresh:${h}`);
  return !!v;
}

export async function cachePermissions(tenantId: string, userId: string, payload: { roles: string[]; permissions: string[] } | string[], ttl = 300) {
  const redis = await getRedisClient();
  const key = `auth:permissions:${tenantId}:${userId}`;
  await redis.set(key, JSON.stringify(payload), { EX: ttl });
}

export async function getCachedPermissions(tenantId: string, userId: string) {
  const redis = await getRedisClient();
  const key = `auth:permissions:${tenantId}:${userId}`;
  const v = await redis.get(key);
  return v ? (JSON.parse(v) as { roles: string[]; permissions: string[] } | string[]) : null;
}

export class RedisSessionStore {
  static async putSession(sessionId: string, payload: Record<string, unknown>, ttlSeconds: number) {
    const r = await getRedisClient();
    await r.set(`auth:session:${sessionId}`, JSON.stringify(payload), { EX: ttlSeconds });
  }

  static async getSession<T>(sessionId: string): Promise<T | null> {
    const r = await getRedisClient();
    const value = await r.get(`auth:session:${sessionId}`);
    return value ? (JSON.parse(value) as T) : null;
  }

  static async revokeSession(sessionId: string, ttlSeconds: number) {
    const r = await getRedisClient();
    await r.del(`auth:session:${sessionId}`);
    await r.set(`auth:revoked-session:${sessionId}`, '1', { EX: ttlSeconds });
  }

  static async isSessionRevoked(sessionId: string): Promise<boolean> {
    const r = await getRedisClient();
    return (await r.exists(`auth:revoked-session:${sessionId}`)) === 1;
  }
}

