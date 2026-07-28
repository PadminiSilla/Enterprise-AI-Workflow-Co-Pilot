import type { Express, RequestHandler } from "express";
import swaggerUi from "swagger-ui-express";

export type OpenApiDocument = {
  openapi: "3.0.3";
  info: { title: string; version: string };
  paths: Record<string, unknown>;
  components?: Record<string, unknown>;
};

export function mountOpenApi(app: Express, document: OpenApiDocument) {
  app.get("/openapi.json", (_req, res) => res.json(document));
  app.use("/docs", ...(swaggerUi.serve as unknown as RequestHandler[]), swaggerUi.setup(document) as unknown as RequestHandler);
}
