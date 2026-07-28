export const resources = [
  "workflows",
  "executions",
  "events",
  "agents",
  "diagrams",
  "projects",
  "integrations",
  "tenants",
  "analytics",
  "runtime_traces"
] as const;

export const actions = ["read", "write", "execute", "approve", "replay", "manage", "administer"] as const;

export type ResourceType = (typeof resources)[number];
export type PermissionAction = (typeof actions)[number];
export type PolicyEffect = "allow" | "deny";
export type Decision = "allow" | "deny";

export interface AuthSubject {
  id: string;
  type: "user" | "service" | "agent" | "api_token";
  tenantId: string;
  roles: string[];
  permissions?: string[];
  attributes?: Record<string, unknown>;
}

export interface ResourceDescriptor {
  type: ResourceType | string;
  id?: string;
  tenantId: string;
  ownerId?: string;
  teamId?: string;
  projectId?: string;
  workflowId?: string;
  attributes?: Record<string, unknown>;
}

export interface AuthorizationContext {
  correlationId?: string;
  ipAddress?: string;
  userAgent?: string;
  now?: string;
  attributes?: Record<string, unknown>;
}

export interface AuthorizationRequest {
  tenantId: string;
  subject: AuthSubject;
  resource: ResourceDescriptor;
  action: PermissionAction | string;
  context?: AuthorizationContext;
}

export interface AuthorizationDecision {
  decision: Decision;
  allowed: boolean;
  reason: string;
  matchedPolicyIds: string[];
  resolvedPermissions: string[];
  obligations: string[];
}

export interface RoleRecord {
  id: string;
  tenantId: string;
  name: string;
  description?: string | null;
  isSystem: boolean;
}

export interface PermissionRecord {
  id: string;
  tenantId: string;
  resource: string;
  action: string;
  scope: string;
  description?: string | null;
}

export interface PolicyRecord {
  id: string;
  tenantId: string;
  name: string;
  effect: PolicyEffect;
  priority: number;
  resources: string[];
  actions: string[];
  subjects: string[];
  conditions: Record<string, unknown>;
  enabled: boolean;
}

declare module "fastify" {
  interface FastifyRequest {
    authzActor?: AuthSubject;
    metricsEndTimer?: (labels?: Record<string, string>) => number;
  }
}
