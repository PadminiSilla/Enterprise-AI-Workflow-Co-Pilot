"use client";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  organization: string;
  roles: string[];
};

export type AuthSession = {
  user: AuthUser;
  accessToken: string;
  tenant: { id: string; name: string; slug: string };
  expiresAt: string;
  remember: boolean;
};

const SESSION_KEY = "enterprise-auth-session";
const ACCESS_TOKEN_KEY = "accessToken";
const TENANT_KEY = "activeTenantId";
const SESSION_HOURS = 8;
const REMEMBER_DAYS = 14;

function getStorage(remember: boolean) {
  return remember ? window.localStorage : window.sessionStorage;
}

function allStorage() {
  return [window.localStorage, window.sessionStorage];
}

export function readAuthSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  for (const storage of allStorage()) {
    const raw = storage.getItem(SESSION_KEY);
    if (!raw) continue;
    try {
      const session = JSON.parse(raw) as AuthSession;
      if (new Date(session.expiresAt).getTime() <= Date.now()) {
        storage.removeItem(SESSION_KEY);
        continue;
      }
      return session;
    } catch {
      storage.removeItem(SESSION_KEY);
    }
  }
  return null;
}

export function persistAuthSession(session: AuthSession) {
  const storage = getStorage(session.remember);
  const other = session.remember ? window.sessionStorage : window.localStorage;
  storage.setItem(SESSION_KEY, JSON.stringify(session));
  other.removeItem(SESSION_KEY);
  window.localStorage.setItem(ACCESS_TOKEN_KEY, session.accessToken);
  window.localStorage.setItem(TENANT_KEY, session.tenant.id);
}

export function clearAuthSession() {
  if (typeof window === "undefined") return;
  for (const storage of allStorage()) storage.removeItem(SESSION_KEY);
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(TENANT_KEY);
}

export function isSessionExpired(session: AuthSession | null) {
  return !session || new Date(session.expiresAt).getTime() <= Date.now();
}

export async function createLocalAuthSession(email: string, password: string, remember: boolean): Promise<AuthSession> {
  await new Promise((resolve) => window.setTimeout(resolve, 650));
  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) throw new Error("Enter a valid work email.");
  if (password.trim().length < 8) throw new Error("Password must be at least 8 characters.");

  const domain = normalizedEmail.split("@")[1] ?? "enterprise.local";
  const orgName = domain.split(".")[0]?.replace(/-/g, " ") || "Enterprise";
  const expiresAt = new Date(Date.now() + (remember ? REMEMBER_DAYS * 24 : SESSION_HOURS) * 60 * 60 * 1000).toISOString();
  const name = normalizedEmail
    .split("@")[0]
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ") || "Platform Admin";

  return {
    accessToken: `local.${crypto.randomUUID()}`,
    expiresAt,
    remember,
    tenant: { id: "tenant-acme", name: `${orgName.charAt(0).toUpperCase()}${orgName.slice(1)} Enterprise`, slug: orgName.toLowerCase() },
    user: {
      id: crypto.randomUUID(),
      email: normalizedEmail,
      name,
      role: "Platform Administrator",
      organization: `${orgName.charAt(0).toUpperCase()}${orgName.slice(1)} Enterprise`,
      roles: ["admin", "operator", "copilot:user"]
    }
  };
}

export async function requestLocalPasswordReset(email: string) {
  await new Promise((resolve) => window.setTimeout(resolve, 520));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim().toLowerCase())) throw new Error("Enter a valid work email.");
}
