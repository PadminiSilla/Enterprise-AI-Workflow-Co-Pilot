import IORedis from "ioredis";
import { config } from "../config";
import type { WorkflowEvent, WorkflowEventType } from "../types/workflow";
import { ExecutionRepository } from "../repositories/ExecutionRepository";

type EventHandler = (event: WorkflowEvent) => void | Promise<void>;

export class EventBus {
  private readonly publisher: IORedis;
  private readonly handlers = new Set<EventHandler>();

  constructor(private readonly repository: ExecutionRepository, redisUrl = config.REDIS_URL) {
    this.publisher = new IORedis(redisUrl, { maxRetriesPerRequest: null });
  }

  subscribe(handler: EventHandler): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  async publish(input: {
    tenantId: string;
    executionId: string;
    workflowId: string;
    type: WorkflowEventType;
    stepId?: string;
    payload?: Record<string, unknown>;
  }): Promise<WorkflowEvent> {
    const event = await this.repository.appendEvent({
      executionId: input.executionId,
      tenantId: input.tenantId,
      workflowId: input.workflowId,
      type: input.type,
      stepId: input.stepId,
      payload: input.payload ?? {}
    });

    await this.publisher.publish(this.channel(input.executionId), JSON.stringify(event));
    await Promise.all([...this.handlers].map((handler) => handler(event)));
    return event;
  }

  channel(executionId: string): string {
    return `workflow-runtime:${executionId}:events`;
  }

  async close(): Promise<void> {
    await this.publisher.quit();
  }
}
