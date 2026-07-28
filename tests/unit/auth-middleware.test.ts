import { signInternalRequest, verifyInternalSignature } from '../../backend/shared/src/auth/internalAuth';

const secret = 'local-secret';
const method = 'POST';
const path = '/api/v1/workflows/execute';
const ts = String(Date.now());
const bodyHash = '';

test('sign and verify internal signature', () => {
  const sig = signInternalRequest(secret, method, path, ts, bodyHash);
  const ok = verifyInternalSignature(secret, sig, method, path, ts, bodyHash);
  expect(ok).toBe(true);
});
