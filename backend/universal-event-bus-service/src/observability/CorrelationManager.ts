import { randomUUID } from "node:crypto";
import type { PublishEventRequest } from "../schemas/eventSchemas";

export class CorrelationManager {
  resolve(request: PublishEventRequest): string {
    return request.correlationId ?? `corr_${randomUUID()}`;
  }
}
