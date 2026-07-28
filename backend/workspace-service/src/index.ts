import express from "express";
import { z } from "zod";

const port = Number(process.env.PORT ?? 8150);
const app = express();
app.use(express.json());

const invitationSchema = z.object({
  email: z.string().email(),
  role: z.enum(["Owner", "Admin", "Developer", "SRE", "Viewer", "Auditor"]),
  teamId: z.string().optional()
});

const roleAssignmentSchema = z.object({
  memberId: z.string(),
  role: z.enum(["Owner", "Admin", "Developer", "SRE", "Viewer", "Auditor"])
});

const apiKeyRotationSchema = z.object({
  keyId: z.string()
});

const state = {
  organization: {
    id: "org-acme",
    name: "Acme Enterprise",
    plan: "Regulated Enterprise",
    region: "us-east-1",
    tenantId: "tenant-acme",
    compliance: ["SOC2", "HIPAA-ready", "PII controls", "Regional residency"],
    subscription: {
      planName: "Regulated Enterprise",
      paymentModel: "monthly",
      basePriceUsd: 2500,
      includedActiveUsers: 100,
      includedWorkflowExecutions: 500,
      includedMemoryQuota: 12000,
      includedStorageGb: 80
    }
  },
  settings: {
    defaultRole: "Developer",
    auditRetentionDays: 365,
    requireSso: true,
    requireApprovalForProduction: true,
    allowedDomains: ["acme.example", "contractors.acme.example"]
  },
  members: [
    { id: "mem-1", name: "Ari Chen", email: "ari.chen@acme.example", role: "Owner", team: "Platform Engineering", status: "active" },
    { id: "mem-2", name: "Maya Patel", email: "maya.patel@acme.example", role: "SRE", team: "Reliability", status: "active" }
  ],
  teams: [
    { id: "team-platform", name: "Platform Engineering", description: "Owns shell, BFF, runtime integrations, and developer experience.", members: 12, owners: ["Ari Chen"], scopes: ["workspace:admin", "environments:promote", "api-keys:manage"] },
    { id: "team-sre", name: "Reliability", description: "Owns observability, incident workflows, and production controls.", members: 8, owners: ["Maya Patel"], scopes: ["runtime:operate", "audit:read", "environments:lock"] }
  ],
  auditEvents: [] as Array<Record<string, unknown>>,
  apiKeys: [
    { id: "key-runtime", name: "Runtime deploy key", owner: "Platform Engineering", scopes: ["runtime:deploy", "events:publish"], lastUsed: "7 min ago", expiresAt: "2026-07-01" }
  ],
  serviceAccounts: [
    { id: "sa-runtime-deployer", name: "runtime-deployer", ownerTeam: "Platform Engineering", scopes: ["deployments:write", "secrets:read"], rotationDue: "2026-06-12" }
  ]
};

function audit(action: string, resource: string, severity: "info" | "warning" | "critical" = "info") {
  state.auditEvents.unshift({
    id: `audit-${Date.now()}`,
    timestamp: new Date().toISOString(),
    actor: "workspace-service",
    action,
    resource,
    severity
  });
}

app.get("/health", (_req, res) => res.json({ status: "ok", service: "workspace-service" }));

app.get("/openapi.json", (_req, res) => {
  res.json({
    openapi: "3.0.3",
    info: { title: "Workspace Service API", version: "0.1.0" },
    paths: {
      "/api/v1/workspace": { get: { summary: "Get workspace snapshot" } },
      "/api/v1/workspace/invitations": { post: { summary: "Invite workspace member" } },
      "/api/v1/workspace/roles": { post: { summary: "Assign workspace role" } },
      "/api/v1/workspace/api-keys/rotate": { post: { summary: "Rotate API key" } }
    }
  });
});

app.get("/api/v1/workspace", (_req, res) => res.json(state));

app.post("/api/v1/workspace/invitations", (req, res) => {
  const parsed = invitationSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid_invitation", issues: parsed.error.issues });
  const member = {
    id: `mem-${Date.now()}`,
    name: "Invited Member",
    email: parsed.data.email,
    role: parsed.data.role,
    team: parsed.data.teamId ?? "Unassigned",
    status: "invited"
  };
  state.members.unshift(member);
  audit("member.invited", parsed.data.email);
  res.status(201).json(state);
});

app.post("/api/v1/workspace/roles", (req, res) => {
  const parsed = roleAssignmentSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid_role_assignment", issues: parsed.error.issues });
  const member = state.members.find((candidate) => candidate.id === parsed.data.memberId);
  if (!member) return res.status(404).json({ error: "member_not_found" });
  member.role = parsed.data.role;
  audit("role.assigned", `${member.email} -> ${parsed.data.role}`);
  res.json(state);
});

app.post("/api/v1/workspace/api-keys/rotate", (req, res) => {
  const parsed = apiKeyRotationSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid_key_rotation", issues: parsed.error.issues });
  const key = state.apiKeys.find((candidate) => candidate.id === parsed.data.keyId);
  if (!key) return res.status(404).json({ error: "api_key_not_found" });
  key.lastUsed = "rotated just now";
  key.expiresAt = "2026-08-01";
  audit("api-key.rotated", key.name);
  res.json(state);
});

app.listen(port, () => {
  console.log(`workspace-service listening on ${port}`);
});
