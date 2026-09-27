import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword } from '../src/core/auth/password';
import { signJwt, verifyJwt } from '../src/core/auth/tokens';
import { AppError } from '@openstock/shared';

describe('Password Hashing', () => {
  it('hashes and verifies matching password', async () => {
    const raw = 'SecurePass123!';
    const hash = await hashPassword(raw);

    expect(hash).toContain(':');
    const isValid = await verifyPassword(raw, hash);
    expect(isValid).toBe(true);
  });

  it('rejects incorrect password', async () => {
    const hash = await hashPassword('CorrectPass123!');
    const isValid = await verifyPassword('WrongPassword!', hash);
    expect(isValid).toBe(false);
  });
});

describe('JWT Tokens', () => {
  const secret = 'test-secret-key-at-least-32-characters-long';

  it('signs and verifies a valid token payload', () => {
    const payload = { sub: 'user-123', email: 'test@example.com' };
    const token = signJwt(payload, secret, 3600);

    const verified = verifyJwt(token, secret);
    expect(verified.sub).toBe('user-123');
    expect(verified.email).toBe('test@example.com');
    expect(verified.exp).toBeGreaterThan(Math.floor(Date.now() / 1000));
  });

  it('throws unauthorized error on tampered token signature', () => {
    const token = signJwt({ sub: 'user-123', email: 'test@example.com' }, secret);
    const tampered = token.slice(0, -4) + 'abcd';

    expect(() => verifyJwt(tampered, secret)).toThrowError(AppError);
  });

  it('throws unauthorized error on expired token', () => {
    const token = signJwt({ sub: 'user-123', email: 'test@example.com' }, secret, -10);

    expect(() => verifyJwt(token, secret)).toThrowError('Token has expired');
  });
});
