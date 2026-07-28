import { Request, Response, NextFunction } from 'express';
import * as crypto from 'node:crypto';
import { verifyInternalSignature } from './internalAuth';

const AUTH_SERVICE = process.env.AUTH_SERVICE_URL || 'http://auth-service:8101';
const INTERNAL_SECRET = process.env.INTERNAL_SERVICE_SECRET || '';

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authorization = req.header('authorization');
  if (!authorization) return res.status(401).json({ error: 'Missing authorization' });

  try {
    const resp = await fetch(`${AUTH_SERVICE}/api/v1/auth/validate`, { method: 'POST', headers: { authorization, 'x-internal-service-secret': INTERNAL_SECRET }, body: JSON.stringify({}) });
    if (resp.status !== 200) return res.status(401).json({ error: 'Invalid token' });
    const payload = (await resp.json()) as { user?: unknown };
    (req as any).user = payload.user;
    next();
  } catch (err) {
    res.status(502).json({ error: 'auth_service_unavailable' });
  }
}

export function requireRoles(required: string[] = []) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!required || required.length === 0) return next();
    const user = (req as any).user;
    if (!user || !user.roles) return res.status(403).json({ error: 'forbidden' });
    const ok = required.some((r) => user.roles.includes(r));
    if (!ok) return res.status(403).json({ error: 'forbidden' });
    next();
  };
}

export function requireInternal(req: Request, res: Response, next: NextFunction) {
  const sig = req.header('x-internal-signature') || '';
  const ts = req.header('x-request-timestamp') || '';
  const id = req.header('x-request-id') || '';
  if (!sig || !ts || !id) return res.status(401).json({ error: 'missing_internal_auth' });
  // replay protection: timestamp within 2 minutes
  const now = Date.now();
  const then = Number(ts);
  if (isNaN(then) || Math.abs(now - then) > 2 * 60 * 1000) return res.status(401).json({ error: 'stale_request' });

  const bodyHash = req.body ? cryptoHash(JSON.stringify(req.body)) : '';
  const ok = verifyInternalSignature(INTERNAL_SECRET, sig, req.method, req.path, ts, bodyHash);
  if (!ok) return res.status(401).json({ error: 'invalid_signature' });
  next();
}

function cryptoHash(payload: string) {
  return crypto.createHash('sha256').update(payload).digest('hex');
}
