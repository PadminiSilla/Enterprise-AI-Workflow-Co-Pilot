import { context, trace } from "@opentelemetry/api";
import { randomUUID } from "node:crypto";
import type { PublishEventRequest } from "../schemas/eventSchemas";
import type { TraceContext } from "../types/event";

export class TraceManager {
  private readonly tracer = trace.getTracer("universal-event-bus-service");

  createTrace(request: PublishEventRequest): TraceContext {
    const activeSpan = trace.getSpan(context.active());
    const active = activeSpan?.spanContext();
    return {
      traceId: request.trace.traceId ?? active?.traceId ?? randomUUID().replaceAll("-", ""),
      spanId: request.trace.spanId ?? active?.spanId ?? randomUUID().slice(0, 16),
      parentSpanId: request.trace.parentSpanId,
      sampled: request.trace.sampled ?? true
    };
  }

  async span<T>(name: string, fn: () => Promise<T>): Promise<T> {
    return this.tracer.startActiveSpan(name, async (span) => {
      try {
        return await fn();
      } catch (error) {
        span.recordException(error as Error);
        throw error;
      } finally {
        span.end();
      }
    });
  }
}
