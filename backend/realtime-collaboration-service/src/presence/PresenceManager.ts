import { getRedis } from "../repositories/RedisClient";
import type { CursorState, PresenceState } from "../types";

export class PresenceManager {
  async join(roomId: string, input: { userId: string; displayName?: string }) {
    const state: PresenceState = {
      roomId,
      userId: input.userId,
      displayName: input.displayName,
      status: "online",
      lastSeenAt: new Date().toISOString()
    };
    await this.set(roomId, input.userId, state);
    return state;
  }

  async leave(roomId: string, userId: string) {
    const state = await this.getOne(roomId, userId);
    if (!state) return;
    await this.set(roomId, userId, { ...state, status: "offline", lastSeenAt: new Date().toISOString() });
  }

  async cursor(roomId: string, userId: string, cursor: CursorState) {
    const state = (await this.getOne(roomId, userId)) ?? { roomId, userId, status: "online", lastSeenAt: new Date().toISOString() };
    await this.set(roomId, userId, { ...state, cursor, status: "online", lastSeenAt: new Date().toISOString() });
  }

  async list(roomId: string) {
    const redis = getRedis();
    const keys = await redis.keys(`presence:${roomId}:*`);
    if (!keys.length) return [];
    const values = await redis.mget(keys);
    return values.filter(Boolean).map((value) => JSON.parse(value as string) as PresenceState);
  }

  private async getOne(roomId: string, userId: string) {
    const value = await getRedis().get(`presence:${roomId}:${userId}`);
    return value ? (JSON.parse(value) as PresenceState) : null;
  }

  private async set(roomId: string, userId: string, state: PresenceState) {
    await getRedis().set(`presence:${roomId}:${userId}`, JSON.stringify(state), "EX", 120);
  }
}
