import { z } from "zod";

export const idParamSchema = z.object({
  id: z.string().min(1).max(200)
});

export const copilotContextQuerySchema = z.object({
  workflowId: z.string().optional(),
  executionId: z.string().optional(),
  sessionId: z.string().optional()
});

export const copilotStreamBodySchema = z.object({
  sessionId: z.string().min(1),
  message: z.string().min(1),
  mode: z.string().default("workspace"),
  workflowId: z.string().optional(),
  executionId: z.string().optional()
});

export type CopilotStreamBody = z.infer<typeof copilotStreamBodySchema>;
