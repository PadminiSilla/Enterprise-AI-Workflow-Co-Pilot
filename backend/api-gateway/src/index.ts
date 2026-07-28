import cors from "cors";
import express, { type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { createHash, randomUUID } from "crypto";
import { auditEvent } from "@enterprise-copilot/shared/auth/audit";
import { signInternalRequest } from "@enterprise-copilot/shared/auth/internalAuth";

type JsonPayload = Record<string, unknown> | unknown[] | null;

type AuthenticatedRequest = Request & {
  tenantId?: string;
  user?: { id: string; email: string; tenantIds: string[]; roles: string[] };
};

const app = express();
const port = process.env.PORT || 8080;
const internalServiceSecret = process.env.INTERNAL_SERVICE_SECRET || "";
if (process.env.NODE_ENV === "production" && !internalServiceSecret) {
  throw new Error("Missing production INTERNAL_SERVICE_SECRET");
}
const corsOrigins = (process.env.CORS_ORIGINS || "http://localhost:3000").split(",");

app.use(express.json());
app.use(helmet());
app.use(cors({
  origin(origin: string | undefined, callback: (error: Error | null, allow?: boolean) => void) {
    if (!origin || corsOrigins.includes("*") || corsOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error("Origin is not allowed"));
  },
  credentials: true
}));
app.use(rateLimit({
  windowMs: 60_000,
  max: Number(process.env.RATE_LIMIT_MAX || 300),
  standardHeaders: true,
  legacyHeaders: false
}));
app.use((req, _res, next) => {
  const sanitize = (value: unknown): unknown => {
    if (typeof value === "string") return value.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "").trim();
    if (Array.isArray(value)) return value.map(sanitize);
    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value as Record<string, unknown>)
          .filter(([key]) => !key.startsWith("$") && !key.includes("."))
          .map(([key, child]) => [key, sanitize(child)])
      );
    }
    return value;
  };
  req.body = sanitize(req.body);
  next();
});

const services = {
  auth: process.env.AUTH_SERVICE_URL || "http://localhost:8101",
  users: process.env.USER_SERVICE_URL || "http://localhost:8111",
  tenants: process.env.TENANT_SERVICE_URL || "http://localhost:8102",
  workflows: process.env.WORKFLOW_SERVICE_URL || "http://localhost:8103",
  orchestration: process.env.ORCHESTRATION_ENGINE_URL || "http://localhost:8104",
  rag: process.env.RAG_SERVICE_URL || "http://localhost:8105",
  projects: process.env.PROJECT_SERVICE_URL || "http://localhost:8106",
  email: process.env.EMAIL_INTELLIGENCE_SERVICE_URL || "http://localhost:8107",
  meetings: process.env.MEETING_INTELLIGENCE_SERVICE_URL || "http://localhost:8108",
  analytics: process.env.ANALYTICS_SERVICE_URL || "http://localhost:8109",
  integrations: process.env.INTEGRATION_SERVICE_URL || "http://localhost:8110",
  diagram: process.env.DIAGRAM_SERVICE_URL || "http://localhost:8112"
};

async function requestJson(method: string, url: string, body?: unknown, headers: Record<string, string> = {}) {
  const timestamp = String(Date.now());
  const requestId = headers["x-request-id"] || randomUUID();
  const bodyStr = body === undefined ? "" : JSON.stringify(body || {});
  const bodyHash = bodyStr ? createHash("sha256").update(bodyStr).digest("hex") : "";
  const sig = signInternalRequest(internalServiceSecret, method, new URL(url).pathname, timestamp, bodyHash);
  const signedHeaders = {
    ...headers,
    "x-request-id": requestId,
    "x-request-timestamp": timestamp,
    "x-internal-signature": sig
  } as Record<string, string>;

  const response = await fetch(url, {
    method,
    headers: body === undefined ? signedHeaders : { "content-type": "application/json", ...signedHeaders },
    body: body === undefined ? undefined : bodyStr
  });

  if (response.status === 204) return { status: 204, payload: null as JsonPayload };
  return { status: response.status, payload: (await response.json()) as JsonPayload };
}

function downstreamHeaders(req: AuthenticatedRequest) {
  return {
    "x-tenant-id": req.tenantId || "",
    "x-user-id": req.user?.id || "",
    "x-user-roles": req.user?.roles.join(",") || "",
    "x-internal-service-secret": internalServiceSecret
  };
}

function sendDownstream(res: Response, _fallbackError?: string) {
  return ({ status, payload }: { status: number; payload: JsonPayload }) => {
    if (status === 204) {
      res.status(204).send();
      return;
    }
    res.status(status).json(payload);
  };
}

function sendUnavailable(res: Response, error: string) {
  return () => res.status(502).json({ error });
}

function requiredRoles(req: Request) {
  if (req.path.startsWith("/api/v1/users") && req.method !== "GET") return ["platform-admin"];
  if (req.method === "POST" && req.path.includes("/api/v1/integrations")) return ["platform-admin", "integration"];
  if (req.method !== "GET" && req.path.startsWith("/api/v1/projects")) return ["platform-admin", "workflow-owner"];
  if (req.path.startsWith("/api/v1/diagrams")) return ["viewer", "user", "manager", "workflow-owner", "service", "admin"];
  return [];
}

async function authenticate(req: AuthenticatedRequest, res: Response, next: () => void) {
  const publicAuthPaths = [
    "/api/v1/auth/login",
    "/api/v1/auth/register",
    "/api/v1/auth/refresh",
    "/api/v1/auth/password-reset/request",
    "/api/v1/auth/password-reset/confirm",
    "/api/v1/auth/email-verification/request",
    "/api/v1/auth/email-verification/confirm"
  ];

  if (req.path === "/health" || req.path === "/api/v1/routes" || publicAuthPaths.includes(req.path)) {
    next();
    return;
  }

  const apiKey = req.header("x-api-key");
  if (apiKey) {
    try {
      const validation = await requestJson("POST", `${services.auth}/api/v1/auth/api-keys/validate`, {}, { "x-api-key": apiKey, "x-internal-service-secret": internalServiceSecret });
      const payload = validation.payload as { valid?: boolean; user?: AuthenticatedRequest["user"] };
      if (validation.status !== 200 || !payload.valid || !payload.user) {
        await auditEvent("auth.api_key.invalid", { ip: req.ip, path: req.path });
        res.status(401).json({ error: "Invalid API key" });
        return;
      }
      req.user = payload.user;
      next();
      return;
    } catch {
      res.status(502).json({ error: "auth_service_unavailable" });
      return;
    }
  }

  const authorization = req.header("authorization");
  if (!authorization) {
    await auditEvent("auth.missing", { ip: req.ip, path: req.path });
    res.status(401).json({ error: "Missing authorization header" });
    return;
  }

  try {
    const validation = await requestJson("POST", `${services.auth}/api/v1/auth/validate`, { requiredRoles: requiredRoles(req) }, { authorization, "x-internal-service-secret": internalServiceSecret });
    const payload = validation.payload as { valid?: boolean; user?: AuthenticatedRequest["user"] };
    if (validation.status !== 200 || !payload.valid || !payload.user) {
      await auditEvent("auth.invalid", { ip: req.ip, path: req.path });
      res.status(401).json({ error: "Invalid token" });
      return;
    }

    req.user = payload.user;
    next();
  } catch {
    res.status(502).json({ error: "auth_service_unavailable" });
  }
}

async function requireTenant(req: AuthenticatedRequest, res: Response, next: () => void) {
  if (req.path === "/health" || req.path === "/api/v1/routes" || req.path.startsWith("/api/v1/auth")) {
    next();
    return;
  }

  const tenantId = req.header("x-tenant-id");
  if (!tenantId) {
    res.status(400).json({ error: "Missing x-tenant-id header" });
    return;
  }

  req.tenantId = tenantId;

  try {
    const membership = await requestJson(
      "GET",
      `${services.tenants}/api/v1/tenants/${tenantId}/memberships?userId=${encodeURIComponent(req.user?.id || "")}`,
      undefined,
      { "x-internal-service-secret": internalServiceSecret }
    );
    const payload = membership.payload as { allowed?: boolean };
    if (membership.status !== 200 || !payload.allowed) {
      res.status(403).json({ error: "Tenant access denied" });
      return;
    }

    next();
  } catch {
    res.status(502).json({ error: "tenant_service_unavailable" });
  }
}

app.use(authenticate);
app.use(requireTenant);

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "api-gateway", routes: Object.keys(services) });
});

app.get("/api/v1/routes", (_req, res) => res.json({ services }));

app.post("/api/v1/auth/login", (req, res) => {
  requestJson("POST", `${services.auth}/api/v1/auth/login`, req.body)
    .then(sendDownstream(res, "auth_service_unavailable"))
    .catch(sendUnavailable(res, "auth_service_unavailable"));
});

for (const path of [
  "/api/v1/auth/register",
  "/api/v1/auth/refresh",
  "/api/v1/auth/password-reset/request",
  "/api/v1/auth/password-reset/confirm",
  "/api/v1/auth/email-verification/request",
  "/api/v1/auth/email-verification/confirm"
]) {
  app.post(path, (req, res) => {
    requestJson("POST", `${services.auth}${path}`, req.body, req.header("authorization") ? { authorization: req.header("authorization") || "" } : {})
      .then(sendDownstream(res, "auth_service_unavailable"))
      .catch(sendUnavailable(res, "auth_service_unavailable"));
  });
}

app.post("/api/v1/auth/logout", (req, res) => {
  requestJson("POST", `${services.auth}/api/v1/auth/logout`, req.body, { "x-internal-service-secret": internalServiceSecret })
    .then(sendDownstream(res, "auth_service_unavailable"))
    .catch(sendUnavailable(res, "auth_service_unavailable"));
});

app.post("/api/v1/auth/api-keys", (req: AuthenticatedRequest, res) => {
  requestJson("POST", `${services.auth}/api/v1/auth/api-keys`, req.body, { authorization: req.header("authorization") || "", "x-internal-service-secret": internalServiceSecret })
    .then(sendDownstream(res, "auth_service_unavailable"))
    .catch(sendUnavailable(res, "auth_service_unavailable"));
});

app.get("/api/v1/tenants/:tenantId", (req, res) => {
  requestJson("GET", `${services.tenants}/api/v1/tenants/${req.params.tenantId}`, undefined, { "x-internal-service-secret": internalServiceSecret })
    .then(sendDownstream(res, "tenant_service_unavailable"))
    .catch(sendUnavailable(res, "tenant_service_unavailable"));
});

app.route("/api/v1/users")
  .get((req: AuthenticatedRequest, res) => {
    requestJson("GET", `${services.users}/api/v1/users`, undefined, downstreamHeaders(req))
      .then(sendDownstream(res, "user_service_unavailable"))
      .catch(sendUnavailable(res, "user_service_unavailable"));
  })
  .post((req: AuthenticatedRequest, res) => {
    requestJson("POST", `${services.users}/api/v1/users`, req.body, downstreamHeaders(req))
      .then(sendDownstream(res, "user_service_unavailable"))
      .catch(sendUnavailable(res, "user_service_unavailable"));
  });

app.get("/api/v1/users/me", (req: AuthenticatedRequest, res) => {
  requestJson("GET", `${services.users}/api/v1/users/me`, undefined, downstreamHeaders(req))
    .then(sendDownstream(res, "user_service_unavailable"))
    .catch(sendUnavailable(res, "user_service_unavailable"));
});

app.route("/api/v1/users/:userId")
  .patch((req: AuthenticatedRequest, res) => {
    requestJson("PATCH", `${services.users}/api/v1/users/${req.params.userId}`, req.body, downstreamHeaders(req))
      .then(sendDownstream(res, "user_service_unavailable"))
      .catch(sendUnavailable(res, "user_service_unavailable"));
  })
  .delete((req: AuthenticatedRequest, res) => {
    requestJson("DELETE", `${services.users}/api/v1/users/${req.params.userId}`, undefined, downstreamHeaders(req))
      .then(sendDownstream(res, "user_service_unavailable"))
      .catch(sendUnavailable(res, "user_service_unavailable"));
  });

app.post("/api/v1/workflows/:workflowId/trigger", (req: AuthenticatedRequest, res) => {
  requestJson("POST", `${services.workflows}/api/v1/workflows/${req.params.workflowId}/trigger`, req.body, downstreamHeaders(req))
    .then(sendDownstream(res, "workflow_service_unavailable"))
    .catch(sendUnavailable(res, "workflow_service_unavailable"));
});

app.post("/api/v1/agents/:agentId/invoke", (req: AuthenticatedRequest, res) => {
  requestJson("POST", `${services.orchestration}/api/v1/agents/${req.params.agentId}/invoke`, req.body, downstreamHeaders(req))
    .then(sendDownstream(res, "orchestration_engine_unavailable"))
    .catch(sendUnavailable(res, "orchestration_engine_unavailable"));
});

app.post("/api/v1/agents/:agentId/stream", async (req: AuthenticatedRequest, res) => {
  try {
    const upstream = await fetch(`${services.orchestration}/api/v1/agents/${req.params.agentId}/stream`, {
      method: "POST",
      headers: { "content-type": "application/json", ...downstreamHeaders(req) },
      body: JSON.stringify(req.body || {})
    });
    res.writeHead(upstream.status, {
      "content-type": "text/event-stream",
      "cache-control": "no-cache",
      connection: "keep-alive"
    });
    if (!upstream.body) {
      res.end();
      return;
    }
    const reader = upstream.body.getReader();
    let streamOpen = true;
    while (streamOpen) {
      const { done, value } = await reader.read();
      if (done) {
        streamOpen = false;
      } else {
        res.write(Buffer.from(value));
      }
    }
    res.end();
  } catch {
    res.status(502).json({ error: "orchestration_engine_unavailable" });
  }
});

app.post("/api/v1/workflows/execute", (req: AuthenticatedRequest, res) => {
  requestJson("POST", `${services.orchestration}/api/v1/workflows/execute`, req.body, downstreamHeaders(req))
    .then(sendDownstream(res, "orchestration_engine_unavailable"))
    .catch(sendUnavailable(res, "orchestration_engine_unavailable"));
});

app.get("/api/v1/agent-runs", (req: AuthenticatedRequest, res) => {
  const workflowRunId = typeof req.query.workflowRunId === "string" ? `?workflowRunId=${encodeURIComponent(req.query.workflowRunId)}` : "";
  requestJson("GET", `${services.orchestration}/api/v1/agent-runs${workflowRunId}`, undefined, downstreamHeaders(req))
    .then(sendDownstream(res, "orchestration_engine_unavailable"))
    .catch(sendUnavailable(res, "orchestration_engine_unavailable"));
});

app.get("/api/v1/agent-memory/:workflowRunId", (req: AuthenticatedRequest, res) => {
  requestJson("GET", `${services.orchestration}/api/v1/agent-memory/${req.params.workflowRunId}`, undefined, downstreamHeaders(req))
    .then(sendDownstream(res, "orchestration_engine_unavailable"))
    .catch(sendUnavailable(res, "orchestration_engine_unavailable"));
});

app.post("/api/v1/rag/query", (req: AuthenticatedRequest, res) => {
  requestJson("POST", `${services.rag}/api/v1/rag/query`, req.body, downstreamHeaders(req))
    .then(sendDownstream(res, "rag_service_unavailable"))
    .catch(sendUnavailable(res, "rag_service_unavailable"));
});

app.route("/api/v1/projects")
  .get((req: AuthenticatedRequest, res) => {
    requestJson("GET", `${services.projects}/api/v1/projects`, undefined, downstreamHeaders(req))
      .then(sendDownstream(res, "project_service_unavailable"))
      .catch(sendUnavailable(res, "project_service_unavailable"));
  })
  .post((req: AuthenticatedRequest, res) => {
    requestJson("POST", `${services.projects}/api/v1/projects`, req.body, downstreamHeaders(req))
      .then(sendDownstream(res, "project_service_unavailable"))
      .catch(sendUnavailable(res, "project_service_unavailable"));
  });

app.route("/api/v1/projects/:projectId")
  .get((req: AuthenticatedRequest, res) => {
    requestJson("GET", `${services.projects}/api/v1/projects/${req.params.projectId}`, undefined, downstreamHeaders(req))
      .then(sendDownstream(res, "project_service_unavailable"))
      .catch(sendUnavailable(res, "project_service_unavailable"));
  })
  .put((req: AuthenticatedRequest, res) => {
    requestJson("PUT", `${services.projects}/api/v1/projects/${req.params.projectId}`, req.body, downstreamHeaders(req))
      .then(sendDownstream(res, "project_service_unavailable"))
      .catch(sendUnavailable(res, "project_service_unavailable"));
  })
  .delete((req: AuthenticatedRequest, res) => {
    requestJson("DELETE", `${services.projects}/api/v1/projects/${req.params.projectId}`, undefined, downstreamHeaders(req))
      .then(sendDownstream(res, "project_service_unavailable"))
      .catch(sendUnavailable(res, "project_service_unavailable"));
  });

app.get("/api/v1/projects/:projectId/diagrams", (req: AuthenticatedRequest, res) => {
  requestJson("GET", `${services.diagram}/api/v1/projects/${req.params.projectId}/diagrams`, undefined, downstreamHeaders(req))
    .then(sendDownstream(res, "diagram_service_unavailable"))
    .catch(sendUnavailable(res, "diagram_service_unavailable"));
});

app.post("/api/v1/projects/:projectId/diagrams", (req: AuthenticatedRequest, res) => {
  requestJson("POST", `${services.diagram}/api/v1/projects/${req.params.projectId}/diagrams`, req.body, downstreamHeaders(req))
    .then(sendDownstream(res, "diagram_service_unavailable"))
    .catch(sendUnavailable(res, "diagram_service_unavailable"));
});

app.post("/api/v1/diagrams", (req: AuthenticatedRequest, res) => {
  requestJson("POST", `${services.diagram}/api/v1/diagrams`, req.body, downstreamHeaders(req))
    .then(sendDownstream(res, "diagram_service_unavailable"))
    .catch(sendUnavailable(res, "diagram_service_unavailable"));
});

app.get("/api/v1/diagrams", (req: AuthenticatedRequest, res) => {
  requestJson("GET", `${services.diagram}/api/v1/diagrams`, undefined, downstreamHeaders(req))
    .then(sendDownstream(res, "diagram_service_unavailable"))
    .catch(sendUnavailable(res, "diagram_service_unavailable"));
});

app.post("/api/v1/diagrams/generate", (req: AuthenticatedRequest, res) => {
  requestJson("POST", `${services.diagram}/api/v1/diagrams/generate`, req.body, downstreamHeaders(req))
    .then(sendDownstream(res, "diagram_service_unavailable"))
    .catch(sendUnavailable(res, "diagram_service_unavailable"));
});

app.post("/api/v1/diagrams/mermaid", (req: AuthenticatedRequest, res) => {
  requestJson("POST", `${services.diagram}/api/v1/diagrams/mermaid`, req.body, downstreamHeaders(req))
    .then(sendDownstream(res, "diagram_service_unavailable"))
    .catch(sendUnavailable(res, "diagram_service_unavailable"));
});

app.post("/api/v1/diagrams/workflow", (req: AuthenticatedRequest, res) => {
  requestJson("POST", `${services.diagram}/api/v1/diagrams/workflow`, req.body, downstreamHeaders(req))
    .then(sendDownstream(res, "diagram_service_unavailable"))
    .catch(sendUnavailable(res, "diagram_service_unavailable"));
});

app.get("/api/v1/diagrams/:diagramId", (req: AuthenticatedRequest, res) => {
  requestJson("GET", `${services.diagram}/api/v1/diagrams/${req.params.diagramId}`, undefined, downstreamHeaders(req))
    .then(sendDownstream(res, "diagram_service_unavailable"))
    .catch(sendUnavailable(res, "diagram_service_unavailable"));
});

app.put("/api/v1/diagrams/:diagramId", (req: AuthenticatedRequest, res) => {
  requestJson("PUT", `${services.diagram}/api/v1/diagrams/${req.params.diagramId}`, req.body, downstreamHeaders(req))
    .then(sendDownstream(res, "diagram_service_unavailable"))
    .catch(sendUnavailable(res, "diagram_service_unavailable"));
});

app.get("/api/v1/diagrams/:diagramId/export", (req: AuthenticatedRequest, res) => {
  requestJson("GET", `${services.diagram}/api/v1/diagrams/${req.params.diagramId}/export`, undefined, downstreamHeaders(req))
    .then(sendDownstream(res, "diagram_service_unavailable"))
    .catch(sendUnavailable(res, "diagram_service_unavailable"));
});

app.get("/api/v1/diagrams/:diagramId/versions", (req: AuthenticatedRequest, res) => {
  requestJson("GET", `${services.diagram}/api/v1/diagrams/${req.params.diagramId}/versions`, undefined, downstreamHeaders(req))
    .then(sendDownstream(res, "diagram_service_unavailable"))
    .catch(sendUnavailable(res, "diagram_service_unavailable"));
});

app.get("/api/v1/diagrams/:diagramId/subscribe", (req: AuthenticatedRequest, res) => {
  requestJson("GET", `${services.diagram}/api/v1/diagrams/${req.params.diagramId}/subscribe`, undefined, downstreamHeaders(req))
    .then(sendDownstream(res, "diagram_service_unavailable"))
    .catch(sendUnavailable(res, "diagram_service_unavailable"));
});

app.post("/api/v1/diagrams/convert-mermaid", (req: AuthenticatedRequest, res) => {
  requestJson("POST", `${services.diagram}/api/v1/diagrams/convert-mermaid`, req.body, downstreamHeaders(req))
    .then(sendDownstream(res, "diagram_service_unavailable"))
    .catch(sendUnavailable(res, "diagram_service_unavailable"));
});

app.post("/api/v1/projects/:projectId/tasks", (req: AuthenticatedRequest, res) => {
  requestJson("POST", `${services.projects}/api/v1/projects/${req.params.projectId}/tasks`, req.body, downstreamHeaders(req))
    .then(sendDownstream(res, "project_service_unavailable"))
    .catch(sendUnavailable(res, "project_service_unavailable"));
});

app.route("/api/v1/projects/:projectId/tasks/:taskId")
  .patch((req: AuthenticatedRequest, res) => {
    requestJson("PATCH", `${services.projects}/api/v1/projects/${req.params.projectId}/tasks/${req.params.taskId}`, req.body, downstreamHeaders(req))
      .then(sendDownstream(res, "project_service_unavailable"))
      .catch(sendUnavailable(res, "project_service_unavailable"));
  })
  .delete((req: AuthenticatedRequest, res) => {
    requestJson("DELETE", `${services.projects}/api/v1/projects/${req.params.projectId}/tasks/${req.params.taskId}`, undefined, downstreamHeaders(req))
      .then(sendDownstream(res, "project_service_unavailable"))
      .catch(sendUnavailable(res, "project_service_unavailable"));
  });

app.post("/api/v1/email/analyze", (req: AuthenticatedRequest, res) => {
  requestJson("POST", `${services.email}/api/v1/email/analyze`, req.body, downstreamHeaders(req))
    .then(sendDownstream(res, "email_intelligence_service_unavailable"))
    .catch(sendUnavailable(res, "email_intelligence_service_unavailable"));
});

app.post("/api/v1/meetings/ingest", (req: AuthenticatedRequest, res) => {
  requestJson("POST", `${services.meetings}/api/v1/meetings/ingest`, req.body, downstreamHeaders(req))
    .then(sendDownstream(res, "meeting_intelligence_service_unavailable"))
    .catch(sendUnavailable(res, "meeting_intelligence_service_unavailable"));
});

app.post("/api/v1/meetings/transcripts", (req: AuthenticatedRequest, res) => {
  requestJson("POST", `${services.meetings}/api/v1/meetings/transcripts`, req.body, downstreamHeaders(req))
    .then(sendDownstream(res, "meeting_intelligence_service_unavailable"))
    .catch(sendUnavailable(res, "meeting_intelligence_service_unavailable"));
});

app.get("/api/v1/analytics/dashboards", (req: AuthenticatedRequest, res) => {
  requestJson("GET", `${services.analytics}/api/v1/analytics/dashboards`, undefined, downstreamHeaders(req))
    .then(sendDownstream(res, "analytics_service_unavailable"))
    .catch(sendUnavailable(res, "analytics_service_unavailable"));
});

app.get("/api/v1/analytics/kpis", (req: AuthenticatedRequest, res) => {
  requestJson("GET", `${services.analytics}/api/v1/analytics/kpis`, undefined, downstreamHeaders(req))
    .then(sendDownstream(res, "analytics_service_unavailable"))
    .catch(sendUnavailable(res, "analytics_service_unavailable"));
});

app.get("/api/v1/integrations/connectors", (req: AuthenticatedRequest, res) => {
  requestJson("GET", `${services.integrations}/api/v1/integrations/connectors`, undefined, downstreamHeaders(req))
    .then(sendDownstream(res, "integration_service_unavailable"))
    .catch(sendUnavailable(res, "integration_service_unavailable"));
});

app.post("/api/v1/integrations/oauth/tokens", (req: AuthenticatedRequest, res) => {
  requestJson("POST", `${services.integrations}/api/v1/integrations/oauth/tokens`, req.body, downstreamHeaders(req))
    .then(sendDownstream(res, "integration_service_unavailable"))
    .catch(sendUnavailable(res, "integration_service_unavailable"));
});

app.post("/api/v1/integrations/webhooks/:provider", (req: AuthenticatedRequest, res) => {
  requestJson("POST", `${services.integrations}/api/v1/integrations/webhooks/${req.params.provider}`, req.body, downstreamHeaders(req))
    .then(sendDownstream(res, "integration_service_unavailable"))
    .catch(sendUnavailable(res, "integration_service_unavailable"));
});

app.listen(port);
