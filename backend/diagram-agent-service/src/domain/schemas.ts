import { z } from "zod";
import { excalidrawSceneSchema, structuredDiagramSchema } from "@enterprise-copilot/shared";

export const createDiagramRequestSchema = z.object({
  prompt: z.string().min(5).max(12_000),
  title: z.string().min(1).max(160).optional(),
  diagramType: z.string().min(1).max(80).default("architecture"),
  projectId: z.string().min(1).max(120).optional(),
  metadata: z.record(z.unknown()).optional()
});

export const updateDiagramRequestSchema = z.object({
  scene: excalidrawSceneSchema,
  title: z.string().min(1).max(160).optional(),
  prompt: z.string().min(1).max(12_000).optional(),
  metadata: z.record(z.unknown()).optional()
});

export const convertMermaidRequestSchema = z.object({
  mermaid: z.string().min(10).max(25_000)
});

export const workflowDiagramRequestSchema = z.object({
  prompt: z.string().min(5).max(12_000).optional(),
  title: z.string().min(1).max(160).optional(),
  projectId: z.string().min(1).max(120).optional()
});

export const generatedDiagramSchema = structuredDiagramSchema;

export type CreateDiagramRequest = z.infer<typeof createDiagramRequestSchema>;
export type UpdateDiagramRequest = z.infer<typeof updateDiagramRequestSchema>;
export type ConvertMermaidRequest = z.infer<typeof convertMermaidRequestSchema>;
export type WorkflowDiagramRequest = z.infer<typeof workflowDiagramRequestSchema>;
