import { describe, it, expect } from 'vitest';
import { sanitizeAuditMetadata } from '../src/core/audit/auditService';

describe('Audit Metadata Sanitization', () => {
  it('redacts sensitive fields like passwords, tokens, and api keys', () => {
    const raw = {
      user: 'test@example.com',
      password: 'superSecretPassword123!',
      token: 'jwt-token-string',
      apiKey: 'xyz-secret-key',
      safeField: 100,
      nested: {
        authorization: 'Bearer token',
        visible: 'yes',
      },
    };

    const sanitized = sanitizeAuditMetadata(raw);

    expect(sanitized.password).toBe('[REDACTED]');
    expect(sanitized.token).toBe('[REDACTED]');
    expect(sanitized.apiKey).toBe('[REDACTED]');
    expect(sanitized.safeField).toBe(100);
    expect((sanitized.nested as Record<string, unknown>).authorization).toBe('[REDACTED]');
    expect((sanitized.nested as Record<string, unknown>).visible).toBe('yes');
  });
});
