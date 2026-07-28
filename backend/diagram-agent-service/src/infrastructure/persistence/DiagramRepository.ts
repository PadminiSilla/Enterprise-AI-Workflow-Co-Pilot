import type { Prisma, PrismaClient } from "@prisma/client";
import type { ExcalidrawScene, StructuredDiagram } from "@enterprise-copilot/shared";

export type CreateDiagramRecordInput = {
  title: string;
  prompt: string;
  diagramType: string;
  projectId?: string | null;
  tenantId?: string | null;
  metadata?: Record<string, unknown>;
  structured: StructuredDiagram;
  scene: ExcalidrawScene;
};

export class DiagramRepository {
  constructor(private readonly prisma: PrismaClient & Record<string, any>) {}

  listByTenant(tenantId: string) {
    return this.prisma.diagram.findMany({
      where: { tenantId },
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, prompt: true, diagramType: true, projectId: true, createdAt: true, updatedAt: true }
    });
  }

  listByProject(params: { tenantId: string; projectId: string }) {
    return this.prisma.diagram.findMany({
      where: { tenantId: params.tenantId, projectId: params.projectId },
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, prompt: true, diagramType: true, projectId: true, createdAt: true, updatedAt: true }
    });
  }

  findById(diagramId: string) {
    return this.prisma.diagram.findUnique({
      where: { id: diagramId },
      include: { versions: true, promptHistories: true }
    });
  }

  async create(data: CreateDiagramRecordInput) {
    const metadata = {
      ...(data.metadata ?? {}),
      structuredDiagram: data.structured
    } satisfies Record<string, unknown>;

    return this.prisma.diagram.create({
      data: {
        title: data.title,
        prompt: data.prompt,
        diagramType: data.diagramType,
        projectId: data.projectId,
        tenantId: data.tenantId ?? null,
        metadata: metadata as unknown as Prisma.InputJsonValue,
        scene: data.scene as Prisma.InputJsonValue,
        versions: { create: [{ versionNumber: 1, scene: data.scene as Prisma.InputJsonValue, note: "initial version" }] },
        promptHistories: { create: [{ prompt: data.prompt }] }
      }
    });
  }

  async update(params: {
    diagramId: string;
    versionNumber: number;
    scene: ExcalidrawScene;
    title?: string;
    prompt?: string;
    metadata?: Record<string, unknown>;
    currentTitle: string;
    currentPrompt: string;
    currentMetadata?: Prisma.JsonValue | null;
  }) {
    return this.prisma.diagram.update({
      where: { id: params.diagramId },
      data: {
        title: params.title ?? params.currentTitle,
        prompt: params.prompt ?? params.currentPrompt,
        metadata: (params.metadata ?? params.currentMetadata ?? {}) as Prisma.InputJsonValue,
        scene: params.scene as Prisma.InputJsonValue,
        versions: { create: [{ versionNumber: params.versionNumber, scene: params.scene as Prisma.InputJsonValue, note: "user update" }] },
        promptHistories:
          params.prompt && params.prompt !== params.currentPrompt
            ? { create: [{ prompt: params.prompt }] }
            : undefined
      },
      include: { versions: true, promptHistories: true }
    });
  }
}
