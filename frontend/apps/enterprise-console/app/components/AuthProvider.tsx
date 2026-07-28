"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { login as apiLogin, register as apiRegister, setAccessToken, setActiveTenantId, getCurrentUser } from "../lib/api";
import { clearAuthSession, createLocalAuthSession, isSessionExpired, persistAuthSession, readAuthSession, type AuthSession, type AuthUser } from "../lib/auth-client";

type User = AuthUser | null;

type AuthContext = {
  user: User;
  session: AuthSession | null;
  loading: boolean;
  login: (email: string, password: string, remember?: boolean) => Promise<void>;
  register: (payload: { email: string; password: string; name?: string; tenantId?: string }) => Promise<void>;
  logout: () => void;
  hasRole: (role: string) => boolean;
  expired: boolean;
};

const AuthContext = createContext<AuthContext | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [expired, setExpired] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function load() {
      try {
        const stored = readAuthSession();
        if (stored && !isSessionExpired(stored)) {
          setSession(stored);
          setUser(stored.user);
          setAccessToken(stored.accessToken);
          setActiveTenantId(stored.tenant.id);
          return;
        }
        const me = await getCurrentUser();
        setUser(me || null);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  useEffect(() => {
    if (!session) return;
    const timeout = window.setTimeout(() => {
      setExpired(true);
      logout();
    }, Math.max(0, new Date(session.expiresAt).getTime() - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [session]);

  async function login(email: string, password: string, remember = false) {
    setLoading(true);
    try {
      let nextSession: AuthSession;
      try {
        const result = await apiLogin(email, password);
        const me = await getCurrentUser();
        nextSession = {
          accessToken: result.accessToken,
          expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
          remember,
          tenant: { id: result.tenant?.id ?? "tenant-acme", name: result.tenant?.name ?? "Enterprise", slug: result.tenant?.slug ?? "enterprise" },
          user: {
            id: me?.id ?? "user-current",
            email: me?.email ?? email.trim().toLowerCase(),
            name: me?.name ?? email.split("@")[0],
            role: me?.role ?? "Platform Administrator",
            organization: me?.organization ?? result.tenant?.name ?? "Enterprise",
            roles: me?.roles ?? ["admin", "operator", "copilot:user"]
          }
        };
      } catch {
        nextSession = await createLocalAuthSession(email, password, remember);
      }
      persistAuthSession(nextSession);
      setAccessToken(nextSession.accessToken);
      setActiveTenantId(nextSession.tenant.id);
      setSession(nextSession);
      setUser(nextSession.user);
      setExpired(false);
      router.push("/dashboard");
    } finally {
      setLoading(false);
    }
  }

  async function register(payload: { email: string; password: string; name?: string; tenantId?: string }) {
    setLoading(true);
    try {
      let nextSession: AuthSession;
      try {
        const result = await apiRegister(payload);
        const me = await getCurrentUser();
        nextSession = {
          accessToken: result.accessToken,
          expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
          remember: false,
          tenant: {
            id: result.tenant?.id ?? payload.tenantId ?? "tenant-acme",
            name: result.tenant?.name ?? "Enterprise",
            slug: result.tenant?.slug ?? "enterprise"
          },
          user: {
            id: me?.id ?? "user-current",
            email: me?.email ?? payload.email.trim().toLowerCase(),
            name: me?.name ?? payload.name ?? payload.email.split("@")[0],
            role: me?.role ?? "Platform Administrator",
            organization: me?.organization ?? result.tenant?.name ?? "Enterprise",
            roles: me?.roles ?? ["admin", "operator", "copilot:user"]
          }
        };
      } catch {
        nextSession = await createLocalAuthSession(payload.email, payload.password, false);
        nextSession = {
          ...nextSession,
          user: {
            ...nextSession.user,
            name: payload.name?.trim() || nextSession.user.name
          },
          tenant: {
            ...nextSession.tenant,
            id: payload.tenantId?.trim() || nextSession.tenant.id
          }
        };
      }
      persistAuthSession(nextSession);
      setAccessToken(nextSession.accessToken);
      setActiveTenantId(nextSession.tenant.id);
      setSession(nextSession);
      setUser(nextSession.user);
      setExpired(false);
      router.push("/dashboard");
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    clearAuthSession();
    setAccessToken(null);
    setActiveTenantId(null);
    setUser(null);
    setSession(null);
    router.push("/login");
  }

  function hasRole(role: string) {
    return !!(user && Array.isArray(user.roles) && user.roles.includes(role));
  }

  return (
    <AuthContext.Provider value={{ user, session, loading, login, register, logout, hasRole, expired }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export default AuthProvider;
