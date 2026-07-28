import { loadConfig, requireTenant, startService, validateBody } from "@enterprise-copilot/shared";
import type { Express, Request, Response } from "express";
import { z } from "zod";
import { classifyPriority, classifySentiment, recommendActions } from "./emailLogic";
import { GmailConnector, ImapConnector } from "./connectors";
import { OpenAiEmailClient } from "./openaiClient";

const config = loadConfig(
  z.object({
    PORT: z.coerce.number().default(8107),
    OPENAI_API_KEY: z.string().optional(),
    OPENAI_MODEL: z.string().default("gpt-4o-mini"),
    INTERNAL_SERVICE_SECRET: z.string().optional(),
    CORS_ORIGINS: z.string().default("http://localhost:3000"),
    LOG_LEVEL: z.string().default("info")
  })
);

const aiClient = new OpenAiEmailClient(config.OPENAI_API_KEY, config.OPENAI_MODEL);
const connectors = {
  imap: new ImapConnector(),
  gmail: new GmailConnector()
};

const analyzeBody = z.object({
  subject: z.string().optional(),
  body: z.string().optional(),
  provider: z.enum(["imap", "gmail"]).optional(),
  messageId: z.string().optional()
});

type EmailProvider = keyof typeof connectors;

function registerRoutes(app: Express) {
  app.post("/api/v1/email/analyze", validateBody(analyzeBody), async (req: Request, res: Response) => {
    const tenantId = requireTenant(req);
    const connector = req.body.provider ? connectors[req.body.provider as EmailProvider] : null;
    const fetched = connector && req.body.messageId ? await connector.fetchMessage(req.body.messageId) : null;
    const subject = req.body.subject || fetched?.subject || "";
    const body = req.body.body || fetched?.body || "";
    const text = `${subject}\n${body}`;

    const summary = await aiClient.summarizeEmail({ subject, body });
    res.json({
      tenantId,
      provider: req.body.provider || "direct",
      summary,
      sentiment: classifySentiment(text),
      priority: classifyPriority(text),
      recommendedActions: recommendActions(text),
      confidence: text ? 0.86 : 0.2
    });
  });
}

startService({
  name: "email-intelligence-service",
  port: config.PORT,
  security: {
    corsOrigins: config.CORS_ORIGINS.split(","),
    internalServiceSecret: config.INTERNAL_SERVICE_SECRET,
    publicPaths: ["/health", "/openapi.json", "/docs"]
  },
  openApi: {
    openapi: "3.0.3",
    info: { title: "Email Intelligence Service API", version: "0.1.0" },
    paths: {
      "/api/v1/email/analyze": { post: { summary: "Summarize, classify, and recommend actions for email" } }
    }
  },
  registerRoutes
});
