import type { Request, Response } from "express";
import { AppError } from "@enterprise-copilot/shared";
import { createDiagramRequestSchema, convertMermaidRequestSchema, updateDiagramRequestSchema, workflowDiagramRequestSchema } from "../domain/schemas";
import type { DiagramService, RequestContext } from "../services/DiagramService";

type Subscriber = Response;

export class DiagramController {
  private readonly subscriptions = new Map<string, Set<Subscriber>>();

  constructor(private readonly service: DiagramService) {}

  list = async (req: Request, res: Response) => {
    const diagrams = await this.service.list(contextFromRequest(req));
    res.json({ diagrams });
  };

  listProject = async (req: Request, res: Response) => {
    const diagrams = await this.service.listProject(req.params.projectId, contextFromRequest(req));
    res.json({ diagrams });
  };

  create = async (req: Request, res: Response) => {
    const input = createDiagramRequestSchema.parse(req.body);
    const diagram = await this.service.create(input, contextFromRequest(req));
    res.status(201).json(diagram);
  };

  generate = async (req: Request, res: Response) => {
    const input = createDiagramRequestSchema.parse(req.body);
    const diagram = await this.service.create(input, contextFromRequest(req));
    res.status(201).json(diagram);
  };

  createProject = async (req: Request, res: Response) => {
    const input = createDiagramRequestSchema.partial().parse(req.body);
    const diagram = await this.service.createProject(req.params.projectId, input, contextFromRequest(req));
    res.status(201).json(diagram);
  };

  createWorkflow = async (req: Request, res: Response) => {
    const input = workflowDiagramRequestSchema.parse(req.body);
    const diagram = await this.service.createWorkflow(input, contextFromRequest(req));
    res.status(201).json(diagram);
  };

  get = async (req: Request, res: Response) => {
    const diagram = await this.service.get(req.params.diagramId, contextFromRequest(req));
    res.json(diagram);
  };

  update = async (req: Request, res: Response) => {
    const input = updateDiagramRequestSchema.parse(req.body);
    const diagram = await this.service.update(req.params.diagramId, input, contextFromRequest(req));
    this.sendDiagramUpdate(req.params.diagramId, { event: "diagram.updated", diagram });
    res.json(diagram);
  };

  export = async (req: Request, res: Response) => {
    const payload = await this.service.export(req.params.diagramId, contextFromRequest(req));
    res.header("content-disposition", `attachment; filename=diagram-${payload.id}.json`);
    res.json(payload);
  };

  versions = async (req: Request, res: Response) => {
    const versions = await this.service.versions(req.params.diagramId, contextFromRequest(req));
    res.json({ versions });
  };

  subscribe = async (req: Request, res: Response) => {
    await this.service.get(req.params.diagramId, contextFromRequest(req));
    const diagramId = req.params.diagramId;

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const clients = this.subscriptions.get(diagramId) ?? new Set<Subscriber>();
    clients.add(res);
    this.subscriptions.set(diagramId, clients);
    res.write(`event: connected\n`);
    res.write(`data: ${JSON.stringify({ diagramId, status: "subscribed" })}\n\n`);

    req.on("close", () => {
      clients.delete(res);
      if (clients.size === 0) this.subscriptions.delete(diagramId);
    });
  };

  convertMermaid = async (req: Request, res: Response) => {
    const input = convertMermaidRequestSchema.parse(req.body);
    const scene = await this.service.convertMermaid(input.mermaid, contextFromRequest(req));
    res.json({ scene });
  };

  private sendDiagramUpdate(diagramId: string, payload: unknown) {
    const observers = this.subscriptions.get(diagramId);
    if (!observers) return;
    observers.forEach((client) => {
      client.write(`event: diagram-update\n`);
      client.write(`data: ${JSON.stringify(payload)}\n\n`);
    });
  }
}

export function contextFromRequest(req: Request): RequestContext {
  return {
    tenantId: header(req, "x-tenant-id"),
    userId: header(req, "x-user-id"),
    roles: header(req, "x-user-roles")
      ?.split(",")
      .map((role) => role.trim())
      .filter(Boolean),
    traceId: header(req, "x-correlation-id") ?? header(req, "x-request-id")
  };
}

export function handleControllerError(error: unknown, res: Response) {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ error: error.code, message: error.message, details: error.details });
    return;
  }
  throw error;
}

function header(req: Request, name: string) {
  const value = req.header(name);
  return value && value.length > 0 ? value : undefined;
}
