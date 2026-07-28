import { z } from "zod";

export const diagramNodeTypeSchema = z.enum([
  "actor",
  "service",
  "database",
  "queue",
  "agent",
  "external",
  "decision",
  "process",
  "document",
  "group"
]);

export const diagramNodeSchema = z.object({
  id: z.string().min(1).max(80).regex(/^[a-zA-Z0-9._:-]+$/),
  label: z.string().min(1).max(120),
  type: diagramNodeTypeSchema.default("service"),
  x: z.number().finite().optional(),
  y: z.number().finite().optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  metadata: z.record(z.unknown()).optional()
});

export const diagramEdgeSchema = z.object({
  from: z.string().min(1).max(80),
  to: z.string().min(1).max(80),
  label: z.string().max(120).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  metadata: z.record(z.unknown()).optional()
});

export const structuredDiagramSchema = z.object({
  title: z.string().min(1).max(160).optional(),
  diagramType: z.string().min(1).max(80).default("architecture"),
  nodes: z.array(diagramNodeSchema).min(1).max(80),
  edges: z.array(diagramEdgeSchema).max(160).default([]),
  layout: z.enum(["left-to-right", "top-to-bottom", "radial"]).default("left-to-right"),
  metadata: z.record(z.unknown()).optional()
});

export const excalidrawSceneSchema = z.object({
  type: z.literal("excalidraw"),
  version: z.string(),
  source: z.string(),
  author: z.string().optional(),
  elements: z.array(z.record(z.unknown())),
  appState: z.record(z.unknown()),
  scrollToContent: z.boolean().optional(),
  selectedElementIds: z.record(z.boolean()).optional(),
  library: z.array(z.unknown()).optional()
});

export type DiagramNodeType = z.infer<typeof diagramNodeTypeSchema>;
export type StructuredDiagramNode = z.infer<typeof diagramNodeSchema>;
export type StructuredDiagramEdge = z.infer<typeof diagramEdgeSchema>;
export type StructuredDiagram = z.infer<typeof structuredDiagramSchema>;
export type ExcalidrawScene = z.infer<typeof excalidrawSceneSchema>;

export type DiagramRecordSummary = {
  id: string;
  title: string;
  prompt: string;
  diagramType: string;
  projectId?: string | null;
  createdAt: Date | string;
  updatedAt?: Date | string;
};

export type DiagramRecordDetail = DiagramRecordSummary & {
  tenantId?: string | null;
  metadata?: Record<string, unknown> | null;
  scene: ExcalidrawScene;
  structured?: StructuredDiagram | null;
};
