import { loadConfig, requireTenant, startService, validateBody } from "@enterprise-copilot/shared";
import type { Express, Request, Response } from "express";
import { z } from "zod";
import { extractActionItems, identifySpeakers, summarizeTranscript } from "./meetingLogic";

const config = loadConfig(
  z.object({
    PORT: z.coerce.number().default(8108),
    OPENAI_API_KEY: z.string().optional(),
    OPENAI_MODEL: z.string().default("gpt-4o-mini"),
    INTERNAL_SERVICE_SECRET: z.string().optional(),
    CORS_ORIGINS: z.string().default("http://localhost:3000"),
    LOG_LEVEL: z.string().default("info")
  })
);

const meetings = new Map<string, unknown>();

const transcriptBody = z.object({
  title: z.string().min(2),
  transcript: z.string().min(1),
  source: z.enum(["upload", "calendar", "teams", "zoom"]).default("upload")
});

function registerRoutes(app: Express) {
  app.post("/api/v1/meetings/transcripts", validateBody(transcriptBody), async (req: Request, res: Response) => {
    const tenantId = requireTenant(req);
    const speakers = identifySpeakers(req.body.transcript);
    const actionItems = extractActionItems(req.body.transcript);
    const meeting = {
      id: `meeting-${Date.now()}`,
      tenantId,
      title: req.body.title,
      source: req.body.source,
      summary: summarizeTranscript(req.body.transcript),
      speakers: [...new Set(speakers.map((turn) => turn.speaker))],
      speakerTurns: speakers,
      actionItems,
      followUpTasks: actionItems.map((item) => ({
        title: item.text,
        source: "meeting",
        status: item.status
      })),
      createdAt: new Date().toISOString()
    };
    meetings.set(meeting.id, meeting);
    res.status(201).json(meeting);
  });

  app.post("/api/v1/meetings/ingest", validateBody(transcriptBody), async (req: Request, res: Response) => {
    req.url = "/api/v1/meetings/transcripts";
    const tenantId = requireTenant(req);
    const speakers = identifySpeakers(req.body.transcript);
    const actionItems = extractActionItems(req.body.transcript);
    const meeting = {
      id: `meeting-${Date.now()}`,
      tenantId,
      title: req.body.title,
      source: req.body.source,
      summary: summarizeTranscript(req.body.transcript),
      speakers: [...new Set(speakers.map((turn) => turn.speaker))],
      actionItems,
      followUpTasks: actionItems.map((item) => ({ title: item.text, status: "todo" }))
    };
    meetings.set(meeting.id, meeting);
    res.status(202).json(meeting);
  });
}

startService({
  name: "meeting-intelligence-service",
  port: config.PORT,
  security: {
    corsOrigins: config.CORS_ORIGINS.split(","),
    internalServiceSecret: config.INTERNAL_SERVICE_SECRET,
    publicPaths: ["/health", "/openapi.json", "/docs"]
  },
  openApi: {
    openapi: "3.0.3",
    info: { title: "Meeting Intelligence Service API", version: "0.1.0" },
    paths: {
      "/api/v1/meetings/transcripts": { post: { summary: "Upload and analyze a meeting transcript" } },
      "/api/v1/meetings/ingest": { post: { summary: "Backward-compatible transcript ingestion endpoint" } }
    }
  },
  registerRoutes
});
