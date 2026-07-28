import { sampleDashboard, sampleAgents, sampleAnalytics, sampleEmailIntelligence, sampleIntegrations, sampleMeetings, sampleProjects, sampleSettings } from "./data";

const apiBase = process.env.NEXT_PUBLIC_API_GATEWAY_URL ?? "";

type FetcherOptions = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
};

function getStoredToken() {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem("accessToken");
  } catch {
    return null;
  }
}

function getStoredTenantId() {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem("activeTenantId");
  } catch {
    return null;
  }
}

async function fetcher<T>(path: string, opts: FetcherOptions = {}): Promise<T> {
  const url = `${apiBase}/api/v1${path}`;
  const headers: Record<string, string> = {
    ...(opts.headers || {}),
  };

  const token = getStoredToken();
  if (token) headers["authorization"] = `Bearer ${token}`;
  const tenantId = getStoredTenantId();
  if (tenantId) headers["x-tenant-id"] = tenantId;

  const response = await fetch(url, {
    method: opts.method || (opts.body ? "POST" : "GET"),
    headers: opts.body ? { "content-type": "application/json", ...headers } : headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: "no-store"
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    let payload: unknown = text;
    try {
      payload = JSON.parse(text || "null");
    } catch {}
    const err = new Error(`API error ${response.status} ${path}`);
    // @ts-ignore
    err.payload = payload;
    throw err;
  }

  const payload = await response.json();
  if (payload && typeof payload === "object" && "success" in payload && "data" in payload) {
    return payload.data as T;
  }
  return payload as T;
}

export async function getDashboardSummary() {
  try {
    return await fetcher<typeof sampleDashboard>("/summary");
  } catch {
    return sampleDashboard;
  }
}

export async function getProjectsData() {
  try {
    return await fetcher<typeof sampleProjects>("/projects");
  } catch {
    return sampleProjects;
  }
}

export async function getMeetingsData() {
  try {
    return await fetcher<typeof sampleMeetings>("/meetings");
  } catch {
    return sampleMeetings;
  }
}

export async function getEmailIntelligenceData() {
  try {
    return await fetcher<typeof sampleEmailIntelligence>("/email-intelligence");
  } catch {
    return sampleEmailIntelligence;
  }
}

export async function getAnalyticsData() {
  try {
    return await fetcher<typeof sampleAnalytics>("/analytics");
  } catch {
    return sampleAnalytics;
  }
}

export async function getIntegrationsData() {
  try {
    return await fetcher<typeof sampleIntegrations>("/integrations");
  } catch {
    return sampleIntegrations;
  }
}

export async function getAgentMonitorData() {
  try {
    return await fetcher<typeof sampleAgents>("/agents");
  } catch {
    return sampleAgents;
  }
}

export async function getSettingsData() {
  try {
    return await fetcher<typeof sampleSettings>("/settings");
  } catch {
    return sampleSettings;
  }
}

export type DiagramSummary = {
  id: string;
  title: string;
  prompt: string;
  diagramType: string;
  projectId?: string;
  createdAt: string;
  updatedAt?: string;
};

export type DiagramDetail = DiagramSummary & {
  scene: ExcalidrawScene;
  metadata?: Record<string, unknown>;
};

export type ExcalidrawScene = {
  type: "excalidraw";
  version: string;
  source: string;
  elements: Array<Record<string, unknown>>;
  appState: Record<string, unknown>;
  scrollToContent?: boolean;
  selectedElementIds?: Record<string, boolean>;
  library?: unknown[];
};

export async function getProjectDiagrams(projectId: string) {
  const payload = await fetcher<{ diagrams: DiagramSummary[] }>(`/projects/${encodeURIComponent(projectId)}/diagrams`);
  return payload.diagrams;
}

export async function createProjectSystemMap(projectId: string, prompt?: string) {
  return await fetcher<DiagramDetail>(`/projects/${encodeURIComponent(projectId)}/diagrams`, {
    method: "POST",
    body: { prompt }
  });
}

export async function getDiagrams() {
  const payload = await fetcher<{ diagrams: DiagramSummary[] }>(`/diagrams`);
  return payload.diagrams;
}

export async function getDiagram(id: string) {
  return await fetcher<DiagramDetail>(`/diagrams/${encodeURIComponent(id)}`);
}

export async function createDiagram(prompt: string, title?: string, diagramType?: string) {
  return await fetcher<DiagramDetail>(`/diagrams`, { method: "POST", body: { prompt, title, diagramType } });
}

export async function saveDiagram(id: string, scene: ExcalidrawScene, title?: string) {
  return await fetcher<DiagramDetail>(`/diagrams/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: { scene, title }
  });
}

export async function getDiagramExport(id: string) {
  return await fetcher<{ id: string; title: string; scene: ExcalidrawScene; metadata?: Record<string, unknown> }>(
    `/diagrams/${encodeURIComponent(id)}/export`
  );
}

export async function convertMermaidDiagram(mermaid: string) {
  return await fetcher<{ scene: unknown }>(`/diagrams/convert-mermaid`, { method: "POST", body: { mermaid } });
}

// Auth helpers
export type LoginResult = {
  accessToken: string;
  refreshToken?: string;
  tenant?: { id: string; name?: string; slug?: string };
};

export async function login(email: string, password: string) {
  return await fetcher<LoginResult>("/auth/login", { method: "POST", body: { email, password } });
}

export async function register(payload: { email: string; password: string; name?: string; tenantId?: string }) {
  return await fetcher<LoginResult>("/auth/register", { method: "POST", body: payload });
}

export function setAccessToken(token: string | null) {
  try {
    if (typeof window === "undefined") return;
    if (token) window.localStorage.setItem("accessToken", token);
    else window.localStorage.removeItem("accessToken");
  } catch {}
}

export function setActiveTenantId(tenantId: string | null) {
  try {
    if (typeof window === "undefined") return;
    if (tenantId) window.localStorage.setItem("activeTenantId", tenantId);
    else window.localStorage.removeItem("activeTenantId");
  } catch {}
}

export async function getCurrentUser() {
  return await fetcher<any>("/users/me");
}
