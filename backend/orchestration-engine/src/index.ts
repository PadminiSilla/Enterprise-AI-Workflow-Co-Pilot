import {
  MultiAgentWorkspace,
  createAgentMessage,
  createAgentQueue,
  createAgentWorker,
  enqueueAgentMessage,
  OpenAiAgentClient,
  type AgentId,
  type WorkflowDefinition
} from "@enterprise-copilot/agents";
import { loadConfig, requireTenant, startService, validateBody } from "@enterprise-copilot/shared";
import type { Express, Request, Response } from "express";
import { z } from "zod";

const config = loadConfig(
  z.object({
    PORT: z.coerce.number().default(8104),
    REDIS_URL: z.string().default("redis://localhost:6379"),
    OPENAI_API_KEY: z.string().optional(),
    OPENAI_MODEL: z.string().default("gpt-4o-mini"),
    INTERNAL_SERVICE_SECRET: z.string().optional(),
    CORS_ORIGINS: z.string().default("http://localhost:3000"),
    LOG_LEVEL: z.string().default("info")
  })
);

const workspace = new MultiAgentWorkspace(new OpenAiAgentClient(config.OPENAI_API_KEY, config.OPENAI_MODEL), { redisUrl: config.REDIS_URL, auditFile: "./logs/orchestration-audit.log" });
const queue = createAgentQueue(config.REDIS_URL);
const worker = createAgentWorker(config.REDIS_URL, async ({ message }) => {
  await workspace.executeMessage(message);
});

worker.on("failed", (job, error) => {
  console.error("agent job failed", { jobId: job?.id, error: error.message });
});

const agentIdSchema = z.enum([
  "orchestrator-agent",
  "research-agent",
  "summarizer-agent",
  "planning-agent",
  "execution-agent"
]);

const invokeBody = z.object({
  goal: z.string().min(1),
  workflowRunId: z.string().optional(),
  enqueue: z.boolean().default(false)
});

const workflowBody = z.object({
  goal: z.string().min(1),
  workflow: z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    entryAgent: agentIdSchema,
    steps: z.array(z.object({
      id: z.string(),
      agent: agentIdSchema,
      instruction: z.string(),
      dependsOn: z.array(z.string()).optional()
    }))
  })
});

async function executeOrQueue(req: Request, agentId: AgentId) {
  const tenantId = requireTenant(req);
  const body = req.body as z.infer<typeof invokeBody>;
  const message = createAgentMessage({
    tenantId,
    to: agentId,
    content: body.goal,
    workflowRunId: body.workflowRunId
  });

  if (body.enqueue) {
    const job = await enqueueAgentMessage(queue, message);
    return { mode: "queued", jobId: job.id, message };
  }

  const outputs = await workspace.executeMessage(message);
  return { mode: "completed", workflowRunId: message.workflowRunId, outputs, memory: workspace.getMemory(message.workflowRunId), logs: workspace.getLogs(message.workflowRunId) };
}

function registerRoutes(app: Express) {
  app.get("/api/v1/agents", (_req, res) => {
    res.json({ agents: workspace.getAgents() });
  });

  app.post("/api/v1/agents/:agentId/invoke", validateBody(invokeBody), async (req: Request, res: Response) => {
    const agentId = agentIdSchema.parse(req.params.agentId);
    const result = await executeOrQueue(req, agentId);
    res.status(result.mode === "queued" ? 202 : 200).json(result);
  });

  app.post("/api/v1/agents/:agentId/stream", validateBody(invokeBody), async (req: Request, res: Response) => {
    const agentId = agentIdSchema.parse(req.params.agentId);
    res.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-cache",
      connection: "keep-alive"
    });

    try {
      const result = await executeOrQueue(req, agentId);
      res.write(`event: started\ndata: ${JSON.stringify({ agentId, mode: result.mode })}\n\n`);
      if ("outputs" in result) {
        for (const output of result.outputs ?? []) {
          res.write(`event: token\ndata: ${JSON.stringify({ content: output })}\n\n`);
        }
      }
      res.write(`event: done\ndata: ${JSON.stringify(result)}\n\n`);
    } catch (error) {
      res.write(`event: error\ndata: ${JSON.stringify({ message: error instanceof Error ? error.message : String(error) })}\n\n`);
    } finally {
      res.end();
    }
  });

  app.post("/api/v1/agents/:agentId/live", validateBody(invokeBody), async (req: Request, res: Response) => {
    const agentId = agentIdSchema.parse(req.params.agentId);
    res.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-cache",
      connection: "keep-alive"
    });

    try {
      const { renderPrompt } = require("@enterprise-copilot/agents");
      const client = new OpenAiAgentClient(config.OPENAI_API_KEY, config.OPENAI_MODEL);
      const body = req.body as z.infer<typeof invokeBody>;
      const prompt = renderPrompt(agentId, body.goal, []);
      for await (const chunk of client.stream(prompt)) {
        res.write(`event: token\ndata: ${JSON.stringify({ chunk })}\n\n`);
      }
      res.write(`event: done\ndata: ${JSON.stringify({ agentId })}\n\n`);
    } catch (err) {
      res.write(`event: error\ndata: ${JSON.stringify({ message: err instanceof Error ? err.message : String(err) })}\n\n`);
    } finally {
      res.end();
    }
  });

  app.post("/api/v1/workflows/execute", validateBody(workflowBody), async (req: Request, res: Response) => {
    const tenantId = requireTenant(req);
    const body = req.body as z.infer<typeof workflowBody>;
    const result = await workspace.executeWorkflow(body.workflow as WorkflowDefinition, tenantId, body.goal);
    res.status(202).json(result);
  });

  app.get("/api/v1/workflows", (_req, res) => {
    const path = require("path");
    const fs = require("fs");
    const dir = path.join(__dirname, "..", "workflows");
    const files = fs.readdirSync(dir).filter((f: string) => f.endsWith(".json"));
    const workflows = files.map((f: string) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf-8")));
    res.json({ workflows });
  });

  app.get("/api/v1/workflows/:id/diagram", (req, res) => {
    const path = require("path");
    const fs = require("fs");
    const { workflowToMermaid } = require("./diagrams");
    const dir = path.join(__dirname, "..", "workflows");
    const id = req.params.id;
    const files = fs.readdirSync(dir).filter((f: string) => f.endsWith(".json"));
    const file = files.map((f: string) => path.join(dir, f)).find((p: string) => p.includes(id));
    if (!file) return res.status(404).json({ error: "workflow not found" });
    const workflow = JSON.parse(fs.readFileSync(file, "utf-8"));
    const mermaid = workflowToMermaid(workflow);
    res.json({ mermaid });
  });

  app.get("/api/v1/audit-logs", (_req, res) => {
    const fs = require("fs");
    const file = "./logs/orchestration-audit.log";
    try {
      const content = fs.readFileSync(file, "utf-8");
      res.type("text/plain").send(content);
    } catch (e) {
      res.status(404).send("");
    }
  });

  app.get("/api/v1/agent-runs", (req: Request, res: Response) => {
    const workflowRunId = typeof req.query.workflowRunId === "string" ? req.query.workflowRunId : undefined;
    res.json({ logs: workspace.getLogs(workflowRunId) });
  });

  app.get("/api/v1/agent-memory/:workflowRunId", (req, res) => {
    res.json({ workflowRunId: req.params.workflowRunId, memory: workspace.getMemory(req.params.workflowRunId) });
  });
}

startService({
  name: "orchestration-engine",
  port: config.PORT,
  security: {
    corsOrigins: config.CORS_ORIGINS.split(","),
    internalServiceSecret: config.INTERNAL_SERVICE_SECRET,
    publicPaths: ["/health", "/openapi.json", "/docs"]
  },
  openApi: {
    openapi: "3.0.3",
    info: { title: "Multi-Agent Orchestration API", version: "0.1.0" },
    paths: {
      "/api/v1/agents": { get: { summary: "List available agents" } },
      "/api/v1/agents/{agentId}/invoke": { post: { summary: "Invoke an agent" } },
      "/api/v1/agents/{agentId}/stream": { post: { summary: "Stream agent execution events using SSE" } },
      "/api/v1/workflows/execute": { post: { summary: "Execute a multi-agent workflow" } },
      "/api/v1/agent-runs": { get: { summary: "List agent execution logs" } },
      "/api/v1/agent-memory/{workflowRunId}": { get: { summary: "Get workflow memory/context" } }
    }
  },
  registerRoutes
});
