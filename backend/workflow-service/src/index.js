const http = require("http");

const port = process.env.PORT || 8103;
const internalServiceSecret = process.env.INTERNAL_SERVICE_SECRET;

const workflowStates = ["draft", "pending_approval", "running", "completed", "failed"];
const workflowRuns = [];

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(payload));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(error);
      }
    });
  });
}

function requiresApproval(goal) {
  return /delete|send|publish|contract|payment|external/i.test(goal || "");
}

const server = http.createServer(async (req, res) => {
  if (req.url !== "/health" && internalServiceSecret && req.headers["x-internal-service-secret"] !== internalServiceSecret) {
    sendJson(res, 401, { error: "internal_service_unauthorized" });
    return;
  }

  if (req.url === "/health") {
    sendJson(res, 200, { status: "ok", service: "workflow-service" });
    return;
  }

  if (req.url === "/api/v1/workflows/schema") {
    sendJson(res, 200, {
      states: workflowStates,
      requiredHeaders: ["x-tenant-id", "authorization"],
      approvalModes: ["automatic", "human_required"]
    });
    return;
  }

  if (req.method === "GET" && req.url === "/api/v1/workflows/runs") {
    const tenantId = req.headers["x-tenant-id"];
    sendJson(res, 200, {
      runs: workflowRuns.filter((run) => run.tenantId === tenantId)
    });
    return;
  }

  if (req.method === "POST" && req.url?.match(/^\/api\/v1\/workflows\/[^/]+\/trigger$/)) {
    try {
      const workflowId = req.url.split("/")[4];
      const tenantId = req.headers["x-tenant-id"];
      const userId = req.headers["x-user-id"];
      const body = await readJson(req);
      const status = requiresApproval(body.goal) ? "pending_approval" : "running";
      const run = {
        id: `run-${Date.now()}`,
        workflowId,
        tenantId,
        requestedBy: userId,
        goal: body.goal || "Untitled workflow run",
        status,
        createdAt: new Date().toISOString(),
        audit: [
          { event: "workflow_triggered", at: new Date().toISOString(), userId },
          { event: status === "pending_approval" ? "approval_requested" : "workflow_started", at: new Date().toISOString() }
        ]
      };

      workflowRuns.push(run);
      sendJson(res, 202, run);
    } catch (error) {
      sendJson(res, 400, { error: "invalid_json" });
    }
    return;
  }

  sendJson(res, 404, { error: "not_found" });
});

server.listen(port, () => {
  console.log(`workflow-service listening on ${port}`);
});
