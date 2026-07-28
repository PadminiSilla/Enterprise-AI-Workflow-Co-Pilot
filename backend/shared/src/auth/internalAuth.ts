import * as crypto from 'node:crypto';

export function signInternalRequest(secret: string, method: string, path: string, timestamp: string, bodyHash = ''): string {
  const h = crypto.createHmac('sha256', secret);
  h.update([method.toUpperCase(), path, timestamp, bodyHash].join('\n'));
  return h.digest('hex');
}

export function verifyInternalSignature(secret: string, signature: string, method: string, path: string, timestamp: string, bodyHash = ''): boolean {
  const expected = signInternalRequest(secret, method, path, timestamp, bodyHash);
  return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(signature, 'hex'));
}
