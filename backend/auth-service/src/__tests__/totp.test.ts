import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generateTotpSecret, totpUri, verifyTotp } from '../mfa/totp';

describe('TOTP MFA utilities', () => {
  it('verifies a standards-compatible six digit TOTP code', () => {
    assert.equal(verifyTotp('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', '287082', 0, 59_000), true);
    assert.equal(verifyTotp('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', '000000', 0, 59_000), false);
  });

  it('generates otpauth enrollment URLs', () => {
    const secret = generateTotpSecret();
    const uri = totpUri({ issuer: 'enterprise-ai-workflow-copilot', accountName: 'admin@example.com', secret });

    assert.match(secret, /^[A-Z2-7]+$/);
    assert.match(uri, /otpauth:\/\/totp\//);
    assert.match(uri, new RegExp(`secret=${secret}`));
  });
});
