import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { buildServer } from '../src/infrastructure/server';
import { loadConfig } from '../src/infrastructure/config';
import { createAuthMiddleware } from '../src/core/auth/middleware';
import { signJwt } from '../src/core/auth/tokens';
import { AppError, ErrorCode } from '@openstock/shared';

describe('Auth Middleware & Route Validation', () => {
  let app: FastifyInstance;
  const config = loadConfig();

  beforeAll(async () => {
    app = await buildServer({ ...config, NODE_ENV: 'test', LOG_LEVEL: 'fatal' });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Auth Middleware', () => {
    const authMiddleware = createAuthMiddleware(config);
    const mockReply = {} as FastifyReply;

    it('throws 401 when Authorization header is missing', async () => {
      const mockReq = { headers: {} } as FastifyRequest;
      await expect(authMiddleware(mockReq, mockReply)).rejects.toThrowError(AppError);
    });

    it('throws 401 when Authorization header does not start with Bearer', async () => {
      const mockReq = { headers: { authorization: 'Basic 12345' } } as FastifyRequest;
      await expect(authMiddleware(mockReq, mockReply)).rejects.toThrowError(AppError);
    });

    it('attaches user to request on valid token', async () => {
      const token = signJwt({ sub: 'user-456', email: 'alice@example.com' }, config.JWT_SECRET);
      const mockReq = {
        headers: { authorization: `Bearer ${token}` },
      } as FastifyRequest;

      await authMiddleware(mockReq, mockReply);
      expect(mockReq.user).toEqual({
        id: 'user-456',
        email: 'alice@example.com',
      });
    });
  });

  describe('Registration & Login Route Validation', () => {
    it('returns 400 VALIDATION_ERROR on invalid registration payload', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/register',
        payload: {
          email: 'not-an-email',
          password: 'short',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    });

    it('returns 400 VALIDATION_ERROR on missing login fields', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/auth/login',
        payload: {},
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    });

    it('returns 401 UNAUTHORIZED when accessing /api/v1/auth/me without token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/auth/me',
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error.code).toBe(ErrorCode.UNAUTHORIZED);
    });
  });
});
