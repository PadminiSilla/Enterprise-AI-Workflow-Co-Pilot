import express, { type Express } from "express";
import { errorHandler, notFoundHandler } from "./errors";
import { createLogger } from "./logger";
import { mountOpenApi, type OpenApiDocument } from "./openapi";
import { securityMiddleware, type SecurityOptions } from "./security";

export type ServiceOptions = {
  name: string;
  port: number;
  openApi: OpenApiDocument;
  security?: SecurityOptions;
  registerRoutes: (app: Express) => void;
};

export function createServiceApp(options: ServiceOptions): Express {
  const app = express();
  const logger = createLogger(options.name);

  app.use(express.json({ limit: "10mb" }));
  app.use(...securityMiddleware(options.security));
  app.use((req, _res, next) => {
    logger.info({ method: req.method, path: req.path }, "request");
    next();
  });

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: options.name });
  });

  mountOpenApi(app, options.openApi);
  options.registerRoutes(app);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export function startService(options: ServiceOptions): Express {
  const app = createServiceApp(options);
  const logger = createLogger(options.name);
  app.listen(options.port, () => {
    logger.info({ port: options.port }, `${options.name} listening`);
  });
  return app;
}
