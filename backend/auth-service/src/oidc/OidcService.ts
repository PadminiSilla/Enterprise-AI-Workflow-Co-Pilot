import jwt from 'jsonwebtoken';
import { config } from '../config';
import type { AuthContext } from '../types';

export class OidcService {
  static discovery() {
    return {
      issuer: config.JWT_ISSUER,
      authorization_endpoint: `${config.PUBLIC_BASE_URL}/api/v1/auth/oauth/{provider}/authorize`,
      token_endpoint: `${config.PUBLIC_BASE_URL}/api/v1/auth/refresh`,
      userinfo_endpoint: `${config.PUBLIC_BASE_URL}/api/v1/oidc/userinfo`,
      jwks_uri: `${config.PUBLIC_BASE_URL}/api/v1/oidc/jwks`,
      response_types_supported: ['code'],
      subject_types_supported: ['public'],
      id_token_signing_alg_values_supported: ['HS256'],
      scopes_supported: ['openid', 'email', 'profile'],
      claims_supported: ['sub', 'email', 'tenantId', 'roles', 'permissions'],
    };
  }

  static jwks() {
    return { keys: [] };
  }

  static userInfo(auth: AuthContext) {
    return {
      sub: auth.userId,
      email: auth.email,
      tenantId: auth.tenantId,
      roles: auth.roles,
      permissions: auth.permissions,
    };
  }

  static signIdToken(auth: AuthContext) {
    return jwt.sign(
      {
        sub: auth.userId,
        email: auth.email,
        tenantId: auth.tenantId,
        roles: auth.roles,
      },
      config.JWT_SECRET,
      {
        algorithm: 'HS256',
        expiresIn: 300,
        issuer: config.JWT_ISSUER,
        audience: config.JWT_AUDIENCE,
      }
    );
  }
}
