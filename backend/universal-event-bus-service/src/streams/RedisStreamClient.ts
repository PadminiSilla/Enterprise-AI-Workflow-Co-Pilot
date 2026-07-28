import IORedis from "ioredis";
import { config } from "../config";
import type { PlatformEvent } from "../types/event";

export class RedisStreamClient {
  private readonly redis: IORedis;

  constructor(redisUrl = config.REDIS_URL, private readonly streamKey = config.EVENT_STREAM_KEY) {
    this.redis = new IORedis(redisUrl, { maxRetriesPerRequest: null });
  }

  async append(event: PlatformEvent): Promise<string> {
    return this.redis.xadd(
      this.streamKey,
      "MAXLEN",
      "~",
      config.MAX_STREAM_LENGTH,
      "*",
      "eventId",
      event.id,
      "tenantId",
      event.tenantId,
      "type",
      event.type,
      "source",
      event.source,
      "correlationId",
      event.correlationId,
      "payload",
      JSON.stringify(event)
    ) as Promise<string>;
  }

  async readSince(lastId = "$", blockMs = 5000): Promise<PlatformEvent[]> {
    const result = await this.redis.xread("BLOCK", blockMs, "STREAMS", this.streamKey, lastId);
    if (!result) return [];
    const [, entries] = result[0] as [string, Array<[string, string[]]>];
    return entries.map(([, fields]: [string, string[]]) => {
      const payloadIndex = fields.indexOf("payload");
      return JSON.parse(fields[payloadIndex + 1]) as PlatformEvent;
    });
  }

  async ready(): Promise<void> {
    await this.redis.ping();
  }

  async close(): Promise<void> {
    await this.redis.quit();
  }
}
