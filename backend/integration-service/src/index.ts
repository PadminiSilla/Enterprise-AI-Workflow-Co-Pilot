import { loadConfig, requireTenant, startService, validateBody } from "@enterprise-copilot/shared";
import type { Express, Request, Response } from "express";
import { z } from "zod";
import { GitHubConnector, NotionConnector, SlackConnector, type ConnectorProvider } from "./connectors";
import { InMemoryOAuthTokenStore } from "./tokenStore";

const config = loadConfig(
  z.object({
    PORT: z.coerce.number().default(8110),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    OAUTH_TOKEN_ENCRYPTION_KEY: z.string().optional(),
    INTERNAL_SERVICE_SECRET: z.string().optional(),
    CORS_ORIGINS: z.string().default("http://localhost:3000"),
    LOG_LEVEL: z.string().default("info")
  })
);

assertProductionSecrets({
  OAUTH_TOKEN_ENCRYPTION_KEY: config.OAUTH_TOKEN_ENCRYPTION_KEY,
  INTERNAL_SERVICE_SECRET: config.INTERNAL_SERVICE_SECRET
});

function assertProductionSecrets(secrets: Record<string, string | undefined>) {
  if (config.NODE_ENV !== "production") return;
  const insecure = new Set(["", "local-development-key", "local-internal-secret-change-me"]);
  for (const [name, value] of Object.entries(secrets)) {
    if (!value || insecure.has(value)) throw new Error(`Missing or insecure production secret: ${name}`);
  }
}

const connectors = {
  slack: new SlackConnector(),
  notion: new NotionConnector(),
  github: new GitHubConnector()
};
const tokenStore = new InMemoryOAuthTokenStore();

const providerSchema = z.enum(["slack", "notion", "github"]);
const oauthBody = z.object({
  provider: providerSchema,
  accessToken: z.string().min(1),
  refreshToken: z.string().optional(),
  expiresAt: z.string().datetime().optional()
});
const webhookBody = z.object({
  type: z.string().min(1),
  payload: z.unknown()
});

function registerRoutes(app: Express) {
  app.get("/api/v1/integrations/connectors", async (req: Request, res: Response) => {
    const tenantId = requireTenant(req);
    res.json({
      tenantId,
      connectors: Object.values(connectors).map((connector) => ({
        id: connector.provider,
        name: connector.provider,
        oauthUrl: connector.buildOAuthUrl(tenantId)
      }))
    });
  });

  app.post("/api/v1/integrations/oauth/tokens", validateBody(oauthBody), async (req: Request, res: Response) => {
    const tenantId = requireTenant(req);
    await tokenStore.save({ tenantId, ...req.body });
    res.status(201).json({ stored: true, provider: req.body.provider });
  });

  app.post("/api/v1/integrations/webhooks/:provider", validateBody(webhookBody), async (req: Request, res: Response) => {
    const provider = providerSchema.parse(req.params.provider) as ConnectorProvider;
    const connector = connectors[provider];
    const result = await connector.handleWebhook({ provider, type: req.body.type, payload: req.body.payload });
    res.status(202).json(result);
  });
}

startService({
  name: "integration-service",
  port: config.PORT,
  security: {
    corsOrigins: config.CORS_ORIGINS.split(","),
    internalServiceSecret: config.INTERNAL_SERVICE_SECRET,
    publicPaths: ["/health", "/openapi.json", "/docs", "/api/v1/integrations/webhooks"]
  },
  openApi: {
    openapi: "3.0.3",
    info: { title: "Integration Service API", version: "0.1.0" },
    paths: {
      "/api/v1/integrations/connectors": { get: { summary: "List Slack, Notion, and GitHub connectors" } },
      "/api/v1/integrations/oauth/tokens": { post: { summary: "Store OAuth tokens" } },
      "/api/v1/integrations/webhooks/{provider}": { post: { summary: "Receive connector webhooks" } }
    }
  },
  registerRoutes
});
