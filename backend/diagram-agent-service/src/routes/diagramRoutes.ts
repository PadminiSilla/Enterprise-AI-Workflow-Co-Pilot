import type { Express, NextFunction, Request, Response } from "express";
import rateLimit from "express-rate-limit";
import type { DiagramController } from "../controllers/DiagramController";
import type { DiagramServiceConfig } from "../config/env";

type Handler = (req: Request, res: Response) => Promise<void>;

export function registerDiagramRoutes(app: Express, controller: DiagramController, config: DiagramServiceConfig) {
  const generateLimiter = rateLimit({
    windowMs: config.DIAGRAM_RATE_LIMIT_WINDOW_MS,
    max: config.DIAGRAM_RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false
  });

  app.get("/api/v1/diagrams", asyncHandler(controller.list));
  app.post("/api/v1/diagrams", generateLimiter, asyncHandler(controller.create));
  app.post("/api/v1/diagrams/generate", generateLimiter, asyncHandler(controller.generate));
  app.post("/api/v1/diagrams/workflow", generateLimiter, asyncHandler(controller.createWorkflow));
  app.post("/api/v1/diagrams/convert-mermaid", generateLimiter, asyncHandler(controller.convertMermaid));
  app.post("/api/v1/diagrams/mermaid", generateLimiter, asyncHandler(controller.convertMermaid));

  app.get("/api/v1/diagrams/:diagramId", asyncHandler(controller.get));
  app.put("/api/v1/diagrams/:diagramId", asyncHandler(controller.update));
  app.get("/api/v1/diagrams/:diagramId/export", asyncHandler(controller.export));
  app.get("/api/v1/diagrams/:diagramId/versions", asyncHandler(controller.versions));
  app.get("/api/v1/diagrams/:diagramId/subscribe", asyncHandler(controller.subscribe));

  app.get("/api/v1/projects/:projectId/diagrams", asyncHandler(controller.listProject));
  app.post("/api/v1/projects/:projectId/diagrams", generateLimiter, asyncHandler(controller.createProject));
}

function asyncHandler(handler: Handler) {
  return (req: Request, res: Response, next: NextFunction) => {
    void handler(req, res).catch(next);
  };
}
