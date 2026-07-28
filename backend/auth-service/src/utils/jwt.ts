import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { config } from '../config';
import type { AuthContext, JwtAccessPayload } from '../types';
import { parseDurationToSeconds } from './time';

export function buildAccessTokenClaims(auth: AuthContext) {
  return {
    sub: auth.userId,
    tenantId: auth.tenantId,
    email: auth.email,
    roles: auth.roles,
    permissions: auth.permissions,
    sessionId: auth.sessionId,
  } as JwtAccessPayload;
}

export function accessTokenTtlSeconds() {
  return parseDurationToSeconds(config.JWT_EXPIRES_IN);
}

export class JwtService {
  static signAccessToken(payload: Omit<JwtAccessPayload, 'iat' | 'exp'>) {
    const expiresInSec = this.parseExpiration(config.JWT_EXPIRES_IN);
    const token = jwt.sign({ ...payload }, config.JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn: expiresInSec,
      issuer: config.JWT_ISSUER,
      audience: config.JWT_AUDIENCE,
    });
    return { token, expiresIn: expiresInSec };
  }

  static verifyAccessToken(token: string): JwtAccessPayload {
    return jwt.verify(token, config.JWT_SECRET, {
      issuer: config.JWT_ISSUER,
      audience: config.JWT_AUDIENCE,
    }) as JwtAccessPayload;
  }

  static createRefreshToken(): { token: string; hash: string; expiresIn: number } {
    const token = crypto.randomBytes(48).toString('hex');
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    const expiresIn = this.parseExpiration(config.REFRESH_TOKEN_EXPIRES_IN);
    return { token, hash, expiresIn };
  }

  static parseExpiration(expiresIn: string): number {
    const match = expiresIn.match(/^(\d+)([smhd])$/);
    if (!match) throw new Error(`Invalid expiration format: ${expiresIn}`);
    const [, num, unit] = match;
    const n = parseInt(num, 10);
    switch (unit) {
      case 's':
        return n;
      case 'm':
        return n * 60;
      case 'h':
        return n * 3600;
      case 'd':
        return n * 86400;
      default:
        throw new Error(`Unknown time unit: ${unit}`);
    }
  }

  static hashToken(token: string) {
    return crypto.createHash('sha256').update(token).digest('hex');
  }
}
