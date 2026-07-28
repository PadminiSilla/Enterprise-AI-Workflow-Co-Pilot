import { z } from "zod";

export const publishEventSchema = z.object({
  type: z.string().min(1),
  source: z.string().min(1),
  tenantId: z.string().min(1),
  correlationId: z.string().min(1).optional(),
  causationId: z.string().min(1).optional(),
  subject: z.string().min(1).optional(),
  priority: z.enum(["low", "normal", "high", "critical"]).default("normal"),
  payload: z.record(z.unknown()).default({}),
  metadata: z.record(z.unknown()).default({}),
  trace: z
    .object({
      traceId: z.string().min(1).optional(),
      spanId: z.string().min(1).optional(),
      parentSpanId: z.string().min(1).optional(),
      sampled: z.boolean().default(true)
    })
    .default({})
});

export const subscribeSchema = z.object({
  tenantId: z.string().min(1),
  filters: z
    .object({
      type: z.string().min(1).optional(),
      source: z.string().min(1).optional(),
      correlationId: z.string().min(1).optional(),
      subject: z.string().min(1).optional()
    })
    .default({}),
  delivery: z
    .object({
      mode: z.enum(["websocket", "webhook", "queue"]).default("websocket"),
      target: z.string().optional()
    })
    .default({})
});

export const eventQuerySchema = z.object({
  tenantId: z.string().min(1),
  type: z.string().min(1).optional(),
  source: z.string().min(1).optional(),
  correlationId: z.string().min(1).optional(),
  subject: z.string().min(1).optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100)
});

export type PublishEventRequest = z.infer<typeof publishEventSchema>;
export type SubscribeRequest = z.infer<typeof subscribeSchema>;
