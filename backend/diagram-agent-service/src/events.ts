import { Queue } from "bullmq";
import IORedis from "ioredis";

export type DiagramEventType =
  | "diagram.created"
  | "diagram.updated"
  | "diagram.generated"
  | "diagram.exported";

export type DiagramEventPayload = {
  eventType: DiagramEventType;
  diagramId: string;
  diagramType: string;
  projectId?: string | null;
  metadata?: Record<string, unknown>;
  userId?: string;
  traceId?: string;
  createdAt: string;
  note?: string;
};

export function createDiagramEventPublisher(redisUrl: string) {
  const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
  const queue = new Queue<DiagramEventPayload>("diagram-events", { connection });

  async function publish(event: DiagramEventPayload) {
    try {
      await queue.add(event.eventType, event, {
        removeOnComplete: true,
        removeOnFail: 1000
      });
    } catch (error) {
      // best-effort queue publication
      // eslint-disable-next-line no-console
      console.warn("Failed to enqueue diagram event", error);
    }

    try {
      await connection.publish("diagram-events", JSON.stringify(event));
    } catch (error) {
      // best-effort Redis pub/sub publication
      // eslint-disable-next-line no-console
      console.warn("Failed to publish diagram event to Redis", error);
    }
  }

  async function close() {
    await queue.close();
    await connection.quit();
  }

  return { publish, close };
}
