import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildServer } from '../src/infrastructure/server.js';
import { loadConfig } from '../src/infrastructure/config.js';

describe('Server Infrastructure', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    const config = loadConfig();
    app = await buildServer({ ...config, NODE_ENV: 'test', LOG_LEVEL: 'fatal' });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('responds with 200 OK on /health', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/health',
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.status).toBe('ok');
    expect(body.version).toBe('0.1.0');
    expect(body.environment).toBe('test');
    expect(body.timestamp).toBeDefined();
  });

  it('handles 404 with standardized error response for non-existent routes', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/non-existent-route',
    });

    expect(response.statusCode).toBe(404);
  });
});
