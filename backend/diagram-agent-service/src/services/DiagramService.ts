import crypto from "crypto";
import { AppError, createLogger, type ExcalidrawScene } from "@enterprise-copilot/shared";
import type { AiDiagramProvider } from "../infrastructure/ai/AiDiagramProvider";
import type { DiagramRepository } from "../infrastructure/persistence/DiagramRepository";
import { mapStructuredDiagramToExcalidraw } from "../mappers/excalidrawMapper";
import { parseMermaidGraph } from "../diagrams";
import type { CreateDiagramRequest, UpdateDiagramRequest } from "../domain/schemas";
import type { DiagramEventPayload } from "../events";

export type DiagramEventPublisher = {
  publish(payload: DiagramEventPayload): Promise<void>;
};

export type DiagramCounters = {
  created: { inc(): void };
  updated: { inc(): void };
  exported: { inc(): void };
  generated: { inc(): void };
  mermaidConversions: { inc(): void };
};

export type RequestContext = {
  tenantId?: string;
  userId?: string;
  roles?: string[];
  traceId?: string;
};

const logger = createLogger("diagram-agent-service");

export class DiagramService {
  constructor(
    private readonly repository: DiagramRepository,
    private readonly aiProvider: AiDiagramProvider,
    private readonly publisher: DiagramEventPublisher,
    private readonly counters: DiagramCounters
  ) {}

  async list(ctx: RequestContext) {
    const tenantId = requireTenant(ctx);
    requireRole(ctx, ["viewer", "workflow-owner", "admin", "manager", "user"]);
    return this.repository.listByTenant(tenantId);
  }

  async listProject(projectId: string, ctx: RequestContext) {
    const tenantId = requireTenant(ctx);
    requireRole(ctx, ["viewer", "workflow-owner", "admin", "manager", "user"]);
    return this.repository.listByProject({ tenantId, projectId });
  }

  async create(input: CreateDiagramRequest, ctx: RequestContext) {
    const tenantId = requireTenant(ctx);
    requireRole(ctx, ["workflow-owner", "admin", "manager", "user"]);
    const title = input.title ?? `Diagram: ${input.diagramType}`;

    const structured = await this.aiProvider.generateStructuredDiagram({
      prompt: input.prompt,
      title,
      diagramType: input.diagramType
    });
    const scene = mapStructuredDiagramToExcalidraw({
      ...structured,
      title: structured.title ?? title,
      diagramType: structured.diagramType ?? input.diagramType
    });

    const diagram = await this.repository.create({
      title: structured.title ?? title,
      prompt: input.prompt,
      diagramType: input.diagramType,
      projectId: input.projectId,
      tenantId,
      metadata: input.metadata,
      structured,
      scene
    });

    this.counters.created.inc();
    this.counters.generated.inc();
    await this.publish("diagram.created", diagram.id, diagram.diagramType, ctx, {
      projectId: diagram.projectId,
      metadata: (diagram.metadata ?? {}) as Record<string, unknown>,
      note: "diagram created from prompt"
    });
    return diagram;
  }

  async createProject(projectId: string, input: Partial<CreateDiagramRequest>, ctx: RequestContext) {
    const prompt =
      input.prompt ??
      `Generate an editable Excalidraw architecture diagram for project ${projectId}. Include main services, data stores, queues, AI agents, integrations, and request/data flows.`;
    return this.create(
      {
        prompt,
        title: input.title ?? `Project ${projectId} system map`,
        diagramType: "project-system-map",
        projectId,
        metadata: { ...(input.metadata ?? {}), source: "project-system-map" }
      },
      ctx
    );
  }

  async createWorkflow(input: { prompt?: string; title?: string; projectId?: string }, ctx: RequestContext) {
    return this.create(
      {
        prompt: input.prompt ?? "Generate an editable workflow diagram that visualizes process stages, actors, automation agents, and decision points.",
        title: input.title ?? "Workflow diagram",
        diagramType: "workflow",
        projectId: input.projectId,
        metadata: { source: "workflow" }
      },
      ctx
    );
  }

  async get(diagramId: string, ctx: RequestContext) {
    const diagram = await this.repository.findById(diagramId);
    if (!diagram) throw new AppError(404, "diagram_not_found", "Diagram was not found");
    assertTenant(diagram.tenantId, ctx);
    requireRole(ctx, ["viewer", "workflow-owner", "admin", "manager", "user"]);
    return diagram;
  }

  async update(diagramId: string, input: UpdateDiagramRequest, ctx: RequestContext) {
    const diagram = await this.repository.findById(diagramId);
    if (!diagram) throw new AppError(404, "diagram_not_found", "Diagram was not found");
    assertTenant(diagram.tenantId, ctx);
    requireRole(ctx, ["workflow-owner", "admin", "manager", "user"]);

    const updated = await this.repository.update({
      diagramId,
      versionNumber: diagram.versions.length + 1,
      scene: input.scene,
      title: input.title,
      prompt: input.prompt,
      metadata: input.metadata,
      currentTitle: diagram.title,
      currentPrompt: diagram.prompt,
      currentMetadata: diagram.metadata
    });

    this.counters.updated.inc();
    await this.publish("diagram.updated", updated.id, updated.diagramType, ctx, {
      projectId: updated.projectId,
      metadata: (updated.metadata ?? {}) as Record<string, unknown>,
      note: "diagram updated"
    });
    return updated;
  }

  async export(diagramId: string, ctx: RequestContext) {
    const diagram = await this.get(diagramId, ctx);
    this.counters.exported.inc();
    await this.publish("diagram.exported", diagram.id, diagram.diagramType, ctx, {
      projectId: diagram.projectId,
      metadata: (diagram.metadata ?? {}) as Record<string, unknown>,
      note: "diagram exported"
    });
    return {
      id: diagram.id,
      title: diagram.title,
      prompt: diagram.prompt,
      scene: diagram.scene as ExcalidrawScene,
      metadata: diagram.metadata
    };
  }

  async versions(diagramId: string, ctx: RequestContext) {
    const diagram = await this.get(diagramId, ctx);
    return [...diagram.versions].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async convertMermaid(mermaid: string, ctx: RequestContext) {
    requireTenant(ctx);
    requireRole(ctx, ["viewer", "workflow-owner", "admin", "manager", "user"]);
    const scene = parseMermaidGraph(mermaid);
    this.counters.mermaidConversions.inc();
    await this.publish("diagram.generated", crypto.randomUUID(), "mermaid-conversion", ctx, {
      metadata: { source: "mermaid" },
      note: "mermaid converted to diagram"
    });
    return scene;
  }

  private async publish(
    eventType: DiagramEventPayload["eventType"],
    diagramId: string,
    diagramType: string,
    ctx: RequestContext,
    extra: Pick<DiagramEventPayload, "projectId" | "metadata" | "note">
  ) {
    try {
      await this.publisher.publish({
        eventType,
        diagramId,
        diagramType,
        userId: ctx.userId,
        traceId: ctx.traceId,
        createdAt: new Date().toISOString(),
        ...extra
      });
    } catch (error) {
      logger.warn({ err: error, eventType, diagramId }, "failed to publish diagram event");
    }
  }
}

function requireTenant(ctx: RequestContext) {
  if (!ctx.tenantId) throw new AppError(400, "missing_tenant", "Missing x-tenant-id context");
  return ctx.tenantId;
}

function assertTenant(resourceTenantId: string | null, ctx: RequestContext) {
  if (!resourceTenantId || !ctx.tenantId || resourceTenantId !== ctx.tenantId) {
    throw new AppError(403, "forbidden", "Tenant access denied");
  }
}

function requireRole(ctx: RequestContext, allowed: string[]) {
  const roles = ctx.roles ?? [];
  if (roles.some((role) => allowed.includes(role))) return;
  throw new AppError(403, "forbidden", "Required role is missing");
}
