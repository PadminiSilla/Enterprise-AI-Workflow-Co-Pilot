import type { FastifyInstance, FastifyRequest } from 'fastify';

export interface TenantContext {
  tenantId: string;
  userId: string;
  userEmail: string;
  roles: string[];
  permissions: string[];
}

export interface JwtPayload {
  sub: string;
  email: string;
  tenantId: string;
  roles: string[];
  permissions: string[];
  iat: number;
  exp: number;
}

export interface RequestWithTenant extends FastifyRequest {
  tenant: TenantContext;
  user: {
    id: string;
    email: string;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  meta?: {
    timestamp: string;
    traceId: string;
  };
}

export interface HealthCheckResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  checks: {
    redis: { status: 'up' | 'down'; latency?: number };
    auth: { status: 'up' | 'down'; latency?: number };
    workflow: { status: 'up' | 'down'; latency?: number };
    agent: { status: 'up' | 'down'; latency?: number };
  };
  timestamp: string;
  uptime: number;
}

export interface ProxyRoute {
  path: string;
  target: string;
  service: string;
  description: string;
}
