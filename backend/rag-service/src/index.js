const http = require("http");

const port = process.env.PORT || 8105;
const internalServiceSecret = process.env.INTERNAL_SERVICE_SECRET;
const knowledgeBase = [
  {
    id: "kb-001",
    tenantId: "tenant-demo",
    title: "Workflow approval policy",
    content: "External sends, contract changes, payments, and destructive actions require human approval."
  },
  {
    id: "kb-002",
    tenantId: "tenant-demo",
    title: "RAG ingestion policy",
    content: "Documents are extracted, chunked, embedded, stored, and filtered by tenant permissions before retrieval."
  },
  {
    id: "kb-003",
    tenantId: "tenant-demo",
    title: "Enterprise console overview",
    content: "The console exposes workflows, agent activity, governance queues, and analytics dashboards."
  }
];

const ingestionPipeline = [
  "upload",
  "extract",
  "chunk",
  "embed",
  "store",
  "retrieve",
  "ground_answer"
];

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

function scoreDocument(query, document) {
  const terms = String(query || "").toLowerCase().split(/\W+/).filter(Boolean);
  const text = `${document.title} ${document.content}`.toLowerCase();
  return terms.reduce((score, term) => score + (text.includes(term) ? 1 : 0), 0);
}

const server = http.createServer(async (req, res) => {
  if (req.url !== "/health" && internalServiceSecret && req.headers["x-internal-service-secret"] !== internalServiceSecret) {
    sendJson(res, 401, { error: "internal_service_unauthorized" });
    return;
  }

  if (req.url === "/health") {
    sendJson(res, 200, { status: "ok", service: "rag-service" });
    return;
  }

  if (req.url === "/api/v1/rag/pipeline") {
    sendJson(res, 200, { pipeline: ingestionPipeline, vectorStore: "azure-ai-search" });
    return;
  }

  if (req.method === "POST" && req.url === "/api/v1/rag/query") {
    try {
      const tenantId = req.headers["x-tenant-id"];
      const body = await readJson(req);
      const matches = knowledgeBase
        .filter((document) => document.tenantId === tenantId)
        .map((document) => ({ ...document, score: scoreDocument(body.query, document) }))
        .filter((document) => document.score > 0)
        .sort((left, right) => right.score - left.score)
        .slice(0, body.topK || 3);

      sendJson(res, 200, {
        query: body.query || "",
        answer: matches.length
          ? `Found ${matches.length} tenant-scoped source(s). Use retrieved context to ground the answer.`
          : "No tenant-scoped context matched the query.",
        sources: matches.map(({ id, title, score }) => ({ id, title, score }))
      });
    } catch (error) {
      sendJson(res, 400, { error: "invalid_json" });
    }
    return;
  }

  sendJson(res, 404, { error: "not_found" });
});

server.listen(port, () => {
  console.log(`rag-service listening on ${port}`);
});
