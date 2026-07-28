export type WorkspaceRole = "Owner" | "Admin" | "Developer" | "SRE" | "Viewer" | "Auditor";
export type EnvironmentStage = "development" | "staging" | "production";
export type EnvironmentStatus = "healthy" | "degraded" | "locked";

export type WorkspaceMember = {
  id: string;
  name: string;
  email: string;
  role: WorkspaceRole;
  team: string;
  status: "active" | "invited" | "suspended";
  permissions?: string[];
  activeSessions?: number;
  recentActivity?: string;
};

export type WorkspaceTeam = {
  id: string;
  name: string;
  description: string;
  members: number;
  owners: string[];
  scopes: string[];
  activeSessions?: number;
  recentActivity?: string[];
  permissions?: string[];
};

export type WorkspaceProject = {
  id: string;
  name: string;
  description: string;
  owner: string;
  ownerTeam: string;
  environment: EnvironmentStage;
  health: "green" | "yellow" | "red";
  status: "active" | "at-risk" | "archived";
  tags: string[];
  services: string[];
  workflows: number;
  createdAt: string;
  updatedAt: string;
  lastActivity: string;
  favorite?: boolean;
};

export type WorkspaceEnvironment = {
  id: string;
  name: string;
  stage: EnvironmentStage;
  status: EnvironmentStatus;
  region: string;
  version: string;
  promotionTarget?: string;
  approvalsRequired: number;
  lockedBy?: string;
};

export type WorkspaceAuditEvent = {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  resource: string;
  result: "success" | "warning" | "error";
  environment: EnvironmentStage;
  severity: "info" | "warning" | "critical";
};

export type WorkspaceNotificationKind = "success" | "warning" | "error" | "ai-recommendation" | "system-event";

export type WorkspaceNotification = {
  id: string;
  kind: WorkspaceNotificationKind;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
};

export type CollaborationItem = {
  id: string;
  title: string;
  kind: "conversation" | "workflow";
  owner: string;
  participants: string[];
  status: "shared" | "review" | "approved";
  updatedAt: string;
  comments: Array<{ id: string; author: string; message: string; mention?: string; timestamp: string }>;
};

export type WorkspaceApiKey = {
  id: string;
  name: string;
  owner: string;
  scopes: string[];
  lastUsed: string;
  expiresAt: string;
};

export type WorkspaceServiceAccount = {
  id: string;
  name: string;
  ownerTeam: string;
  scopes: string[];
  rotationDue: string;
};

export type WorkspaceSnapshot = {
  organization: {
    id: string;
    name: string;
    plan: string;
    region: string;
    tenantId: string;
    compliance: string[];
  };
  settings: {
    defaultRole: WorkspaceRole;
    auditRetentionDays: number;
    requireSso: boolean;
    requireApprovalForProduction: boolean;
    allowedDomains: string[];
  };
  members: WorkspaceMember[];
  teams: WorkspaceTeam[];
  projects: WorkspaceProject[];
  environments: WorkspaceEnvironment[];
  auditEvents: WorkspaceAuditEvent[];
  apiKeys: WorkspaceApiKey[];
  serviceAccounts: WorkspaceServiceAccount[];
  activityFeed: Array<{ id: string; timestamp: string; title: string; detail: string; actor: string }>;
  notifications: WorkspaceNotification[];
  collaboration: CollaborationItem[];
};

const apiBase = process.env.NEXT_PUBLIC_API_GATEWAY_URL ?? "";

async function workspaceFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  try {
    const response = await fetch(`${apiBase}/api/v1/workspace${path}`, {
      ...options,
      headers: {
        "content-type": "application/json",
        ...(options.headers ?? {})
      },
      cache: "no-store"
    });
    if (!response.ok) throw new Error(`Workspace API failed: ${response.status}`);
    const payload = await response.json();
    return (payload.data ?? payload) as T;
  } catch {
    return workspaceFallback as T;
  }
}

export async function getWorkspaceSnapshot() {
  return workspaceFetch<WorkspaceSnapshot>("");
}

export async function inviteWorkspaceMember(payload: { email: string; role: WorkspaceRole; teamId?: string }) {
  return workspaceFetch<WorkspaceSnapshot>("/invitations", { method: "POST", body: JSON.stringify(payload) });
}

export async function promoteEnvironment(payload: { projectId: string; from: EnvironmentStage; to: EnvironmentStage }) {
  return workspaceFetch<WorkspaceSnapshot>("/promotions", { method: "POST", body: JSON.stringify(payload) });
}

export async function rotateApiKey(payload: { keyId: string }) {
  return workspaceFetch<WorkspaceSnapshot>("/api-keys/rotate", { method: "POST", body: JSON.stringify(payload) });
}

export const workspaceFallback: WorkspaceSnapshot = {
  organization: {
    id: "org-acme",
    name: "Acme Enterprise",
    plan: "Regulated Enterprise",
    region: "us-east-1",
    tenantId: "tenant-acme",
    compliance: ["SOC2", "HIPAA-ready", "PII controls", "Regional residency"]
  },
  settings: {
    defaultRole: "Developer",
    auditRetentionDays: 365,
    requireSso: true,
    requireApprovalForProduction: true,
    allowedDomains: ["acme.example", "contractors.acme.example"]
  },
  members: [
    { id: "mem-1", name: "Ari Chen", email: "ari.chen@acme.example", role: "Owner", team: "Platform Engineering", status: "active", permissions: ["workspace:admin", "projects:write"], activeSessions: 2, recentActivity: "Edited workspace policy" },
    { id: "mem-2", name: "Maya Patel", email: "maya.patel@acme.example", role: "SRE", team: "Reliability", status: "active", permissions: ["runtime:operate", "audit:read"], activeSessions: 3, recentActivity: "Reviewed production deployment" },
    { id: "mem-3", name: "Jon Bell", email: "jon.bell@acme.example", role: "Developer", team: "Workflow Automation", status: "active", permissions: ["workflows:write"], activeSessions: 1, recentActivity: "Commented on workflow" },
    { id: "mem-4", name: "Nora Lim", email: "nora.lim@acme.example", role: "Auditor", team: "Governance", status: "invited", permissions: ["audit:read"], activeSessions: 0, recentActivity: "Invitation sent" }
  ],
  teams: [
    { id: "team-platform", name: "Platform Engineering", description: "Owns shell, BFF, runtime integrations, and developer experience.", members: 12, owners: ["Ari Chen"], scopes: ["workspace:admin", "environments:promote", "api-keys:manage"], permissions: ["Admin", "Deploy", "Manage keys"], activeSessions: 8, recentActivity: ["API key rotated", "Project favorite changed"] },
    { id: "team-sre", name: "Reliability", description: "Owns observability, incident workflows, and production controls.", members: 8, owners: ["Maya Patel"], scopes: ["runtime:operate", "audit:read", "environments:lock"], permissions: ["Operate runtime", "Read audit"], activeSessions: 6, recentActivity: ["Deployment reviewed", "Incident workflow shared"] },
    { id: "team-automation", name: "Workflow Automation", description: "Builds governed automation templates and agent workflows.", members: 16, owners: ["Jon Bell"], scopes: ["workflows:write", "marketplace:publish"], permissions: ["Create workflows", "Publish templates"], activeSessions: 11, recentActivity: ["Workflow comment added", "Template updated"] },
    { id: "team-governance", name: "Governance", description: "Reviews approvals, audit trails, and policy exceptions.", members: 5, owners: ["Nora Lim"], scopes: ["audit:read", "authorization:review"], permissions: ["Review policy", "Export audit"], activeSessions: 2, recentActivity: ["Audit export prepared", "Exception reviewed"] }
  ],
  projects: [
    { id: "proj-incident", name: "Incident Response Automation", description: "Golden path remediation workflows for production incidents.", owner: "Maya Patel", ownerTeam: "Reliability", environment: "staging", health: "green", status: "active", tags: ["incident", "sre", "runbooks"], services: ["workflow-runtime-engine", "event-bus", "observability"], workflows: 9, createdAt: "2026-05-12", updatedAt: "2026-07-27", lastActivity: "12 min ago", favorite: false },
    { id: "proj-marketplace", name: "Workflow Marketplace", description: "Internal template lifecycle and publishing controls.", owner: "Jon Bell", ownerTeam: "Workflow Automation", environment: "production", health: "yellow", status: "at-risk", tags: ["templates", "governance"], services: ["orchestration-bff-service", "authorization-service"], workflows: 24, createdAt: "2026-04-18", updatedAt: "2026-07-26", lastActivity: "31 min ago" },
    { id: "proj-memory", name: "Memory Governance", description: "Tenant memory graph controls, retention, and semantic search policy.", owner: "Nora Lim", ownerTeam: "Governance", environment: "development", health: "green", status: "active", tags: ["memory", "privacy", "ai"], services: ["ai-memory-knowledge-graph-service"], workflows: 6, createdAt: "2026-06-02", updatedAt: "2026-07-22", lastActivity: "1h ago" }
  ],
  environments: [
    { id: "env-dev", name: "Development", stage: "development", status: "healthy", region: "us-east-1", version: "dev-20260529.4", promotionTarget: "staging", approvalsRequired: 0 },
    { id: "env-staging", name: "Staging", stage: "staging", status: "healthy", region: "us-east-1", version: "staging-20260529.2", promotionTarget: "production", approvalsRequired: 1 },
    { id: "env-prod", name: "Production", stage: "production", status: "locked", region: "us-east-1", version: "prod-20260528.9", approvalsRequired: 2, lockedBy: "Change window freeze" }
  ],
  auditEvents: [
    { id: "audit-1", timestamp: "2026-07-28 10:42:18", actor: "ari.chen@acme.example", action: "role.assigned", resource: "Maya Patel -> SRE", result: "success", environment: "production", severity: "info" },
    { id: "audit-2", timestamp: "2026-07-28 10:34:02", actor: "maya.patel@acme.example", action: "environment.promotion.requested", resource: "Incident Response Automation staging -> production", result: "warning", environment: "staging", severity: "warning" },
    { id: "audit-3", timestamp: "2026-07-28 09:58:44", actor: "service-account/runtime-deployer", action: "api-key.rotated", resource: "Runtime deploy key", result: "success", environment: "production", severity: "info" },
    { id: "audit-4", timestamp: "2026-07-28 09:30:21", actor: "nora.lim@acme.example", action: "policy.exception.reviewed", resource: "Marketplace publish exception", result: "error", environment: "development", severity: "critical" }
  ],
  apiKeys: [
    { id: "key-runtime", name: "Runtime deploy key", owner: "Platform Engineering", scopes: ["runtime:deploy", "events:publish"], lastUsed: "7 min ago", expiresAt: "2026-07-01" },
    { id: "key-marketplace", name: "Marketplace publisher", owner: "Workflow Automation", scopes: ["marketplace:publish"], lastUsed: "2h ago", expiresAt: "2026-06-15" }
  ],
  serviceAccounts: [
    { id: "sa-runtime-deployer", name: "runtime-deployer", ownerTeam: "Platform Engineering", scopes: ["deployments:write", "secrets:read"], rotationDue: "2026-06-12" },
    { id: "sa-observability-reader", name: "observability-reader", ownerTeam: "Reliability", scopes: ["metrics:read", "traces:read"], rotationDue: "2026-07-04" }
  ],
  activityFeed: [
    { id: "act-1", timestamp: "10:48", title: "Golden Path workflow promoted to staging", detail: "Incident Response Automation passed policy checks.", actor: "Maya Patel" },
    { id: "act-2", timestamp: "10:31", title: "Nora Lim invited", detail: "Auditor access pending SSO acceptance.", actor: "Ari Chen" },
    { id: "act-3", timestamp: "09:58", title: "Runtime deploy key rotated", detail: "Rotation completed by service account.", actor: "runtime-deployer" },
    { id: "act-4", timestamp: "09:22", title: "Shared workflow comment added", detail: "@Maya requested a rollback guard before approval.", actor: "Jon Bell" },
    { id: "act-5", timestamp: "08:55", title: "Runtime event acknowledged", detail: "Queue latency warning linked to incident workspace.", actor: "AI Operations" }
  ],
  notifications: [
    { id: "note-1", kind: "ai-recommendation", title: "AI recommendation", message: "Add a production rollback approval to Incident Response Automation.", timestamp: "10:49", read: false },
    { id: "note-2", kind: "warning", title: "Promotion needs review", message: "Marketplace publishing controls have one unresolved governance exception.", timestamp: "10:33", read: false },
    { id: "note-3", kind: "success", title: "Key rotated", message: "Runtime deploy key rotation completed successfully.", timestamp: "09:58", read: true },
    { id: "note-4", kind: "system-event", title: "Runtime synchronized", message: "Workspace events are synchronized with the collaboration service fallback.", timestamp: "09:41", read: true },
    { id: "note-5", kind: "error", title: "Policy exception blocked", message: "A marketplace template publish request failed policy validation.", timestamp: "09:30", read: false }
  ],
  collaboration: [
    { id: "collab-1", title: "Incident triage thread", kind: "conversation", owner: "Maya Patel", participants: ["Ari Chen", "Jon Bell", "AI Operations"], status: "shared", updatedAt: "10:51", comments: [{ id: "c1", author: "Maya Patel", message: "Please review the pager handoff summary.", mention: "@Ari", timestamp: "10:50" }, { id: "c2", author: "AI Operations", message: "Suggested linking the failed deployment trace.", timestamp: "10:49" }] },
    { id: "collab-2", title: "Rollback guard workflow", kind: "workflow", owner: "Jon Bell", participants: ["Maya Patel", "Nora Lim"], status: "review", updatedAt: "10:37", comments: [{ id: "c3", author: "Nora Lim", message: "Add audit evidence before production approval.", mention: "@Jon", timestamp: "10:35" }] },
    { id: "collab-3", title: "Memory retention review", kind: "conversation", owner: "Nora Lim", participants: ["Ari Chen", "AI Operations"], status: "approved", updatedAt: "09:44", comments: [{ id: "c4", author: "Ari Chen", message: "Approved after regional retention control check.", timestamp: "09:42" }] }
  ]
};
