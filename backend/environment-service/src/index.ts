import express from "express";
import { z } from "zod";

const port = Number(process.env.PORT ?? 8151);
const app = express();
app.use(express.json());

const promotionSchema = z.object({
  projectId: z.string(),
  from: z.enum(["development", "staging", "production"]),
  to: z.enum(["development", "staging", "production"]),
  requestedBy: z.string().optional()
});

const lockSchema = z.object({
  environmentId: z.string(),
  reason: z.string().min(3)
});

const environments = [
  { id: "env-dev", name: "Development", stage: "development", status: "healthy", region: "us-east-1", version: "dev-20260529.4", promotionTarget: "staging", approvalsRequired: 0 },
  { id: "env-staging", name: "Staging", stage: "staging", status: "healthy", region: "us-east-1", version: "staging-20260529.2", promotionTarget: "production", approvalsRequired: 1 },
  { id: "env-prod", name: "Production", stage: "production", status: "locked", region: "us-east-1", version: "prod-20260528.9", approvalsRequired: 2, lockedBy: "Change window freeze" }
];

const promotions: Array<Record<string, unknown>> = [];

app.get("/health", (_req, res) => res.json({ status: "ok", service: "environment-service" }));

app.get("/openapi.json", (_req, res) => {
  res.json({
    openapi: "3.0.3",
    info: { title: "Environment Service API", version: "0.1.0" },
    paths: {
      "/api/v1/environments": { get: { summary: "List environments" } },
      "/api/v1/environments/promotions": { get: { summary: "List promotions" }, post: { summary: "Request promotion" } },
      "/api/v1/environments/locks": { post: { summary: "Lock environment" } }
    }
  });
});

app.get("/api/v1/environments", (_req, res) => res.json({ environments }));
app.get("/api/v1/environments/promotions", (_req, res) => res.json({ promotions }));

app.post("/api/v1/environments/promotions", (req, res) => {
  const parsed = promotionSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid_promotion", issues: parsed.error.issues });
  const promotion = {
    id: `promo-${Date.now()}`,
    ...parsed.data,
    status: parsed.data.to === "production" ? "approval_required" : "approved",
    requestedAt: new Date().toISOString()
  };
  promotions.unshift(promotion);
  res.status(201).json(promotion);
});

app.post("/api/v1/environments/locks", (req, res) => {
  const parsed = lockSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid_lock", issues: parsed.error.issues });
  const env = environments.find((candidate) => candidate.id === parsed.data.environmentId);
  if (!env) return res.status(404).json({ error: "environment_not_found" });
  env.status = "locked";
  env.lockedBy = parsed.data.reason;
  res.json(env);
});

app.listen(port, () => {
  console.log(`environment-service listening on ${port}`);
});
