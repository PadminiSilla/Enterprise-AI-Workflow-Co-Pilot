import type { FastifyReply, FastifyRequest } from 'fastify';

// ============================================================================
// Auth Context
// ============================================================================

export interface AuthContext {
  sessionId?: string;
  userId: string;
  tenantId: string;
  email: string;
  roles: string[];
  permissions: string[];
}

export interface AuthenticatedRequest extends FastifyRequest {
  auth: AuthContext;
}

// ============================================================================
// JWT Payloads
// ============================================================================

export interface JwtAccessPayload {
  sub: string;
  tenantId: string;
  email: string;
  roles: string[];
  permissions: string[];
  sessionId?: string;
  iat: number;
  exp: number;
}

export interface JwtRefreshPayload {
  sub: string;
  tenantId: string;
  sessionId: string;
  iat: number;
  exp: number;
}

// ============================================================================
// Request/Response DTOs
// ============================================================================

export interface SignUpRequest {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  tenantName?: string;
  tenantSlug?: string;
}

export interface SignInRequest {
  email: string;
  password: string;
  tenantSlug?: string; // Optional: if user belongs to multiple tenants
  mfaCode?: string;
  deviceFingerprint?: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface PasswordResetRequest {
  email: string;
}

export interface PasswordResetConfirmRequest {
  token: string;
  newPassword: string;
}

export interface VerifyEmailRequest {
  token: string;
}

export interface InviteUserRequest {
  email: string;
  roleId: string;
  message?: string;
}

export interface AuthResponse {
  success: boolean;
  data?: {
    accessToken: string;
    refreshToken: string;
    user: UserProfile;
    tenant: TenantInfo;
  };
  error?: {
    code: string;
    message: string;
  };
}

export interface UserProfile {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  emailVerified: boolean;
}

export interface TenantInfo {
  id: string;
  name: string;
  slug: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface RequestMetadata {
  ipAddress?: string;
  userAgent?: string;
  traceId?: string;
}

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    authorize: (policy: PolicyRequirement) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }

  interface FastifyRequest {
    auth?: AuthContext;
  }

}

export interface PolicyRequirement {
  roles?: string[];
  permissions?: string[];
  requireAllPermissions?: boolean;
}

// ============================================================================
// Error Types
// ============================================================================

export class AuthError extends Error {
  constructor(
    public code: string,
    public statusCode: number,
    message: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export type ErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'USER_NOT_FOUND'
  | 'USER_ALREADY_EXISTS'
  | 'ACCOUNT_LOCKED'
  | 'EMAIL_NOT_VERIFIED'
  | 'MFA_REQUIRED'
  | 'MFA_INVALID'
  | 'INVALID_TOKEN'
  | 'TOKEN_EXPIRED'
  | 'WEAK_PASSWORD'
  | 'PERMISSION_DENIED'
  | 'TENANT_NOT_FOUND'
  | 'INVALID_REQUEST'
  | 'INTERNAL_ERROR';

// ============================================================================
// Pagination
// ============================================================================

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}
