import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import sensible from '@fastify/sensible';
import { createDatabaseClient, Database } from '@openstock/database';
import { AppError, ErrorCode } from '@openstock/shared';
import { Config } from './config';
import { registerAuthRoutes } from '../core/auth/routes';
import { registerOrganizationRoutes } from '../core/organization/routes';

export interface ServerOptions {
  config: Config;
  db?: Database;
}

export async function buildServer(config: Config, customDb?: Database): Promise<FastifyInstance> {
  const app = Fastify({
    logger:
      config.NODE_ENV === 'test'
        ? false
        : {
            level: config.LOG_LEVEL,
            transport:
              config.NODE_ENV === 'development'
                ? {
                    target: 'pino-pretty',
                    options: {
                      colorize: true,
                      translateTime: 'HH:MM:ss Z',
                      ignore: 'pid,hostname',
                    },
                  }
                : undefined,
          },
  });

  // Database initialization
  const db = customDb || createDatabaseClient({ connectionString: config.DATABASE_URL }).db;

  // Plugins
  await app.register(cors, {
    origin: config.CORS_ORIGIN === '*' ? true : config.CORS_ORIGIN.split(','),
    credentials: true,
  });

  await app.register(sensible);

  // Global standardized error handler
  app.setErrorHandler((error, request, reply) => {
    request.log.error(error);

    if (error instanceof AppError) {
      return reply.status(error.statusCode).send(error.toJSON());
    }

    // Fastify schema validation error
    if (
      error &&
      typeof error === 'object' &&
      'validation' in error &&
      (error as { validation?: unknown }).validation
    ) {
      const fastifyErr = error as { message: string; validation: unknown };
      return reply.status(400).send({
        error: {
          code: ErrorCode.VALIDATION_ERROR,
          message: fastifyErr.message,
          details: fastifyErr.validation as Record<string, unknown>,
          timestamp: new Date().toISOString(),
        },
      });
    }

    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    // Unhandled internal server error
    return reply.status(500).send({
      error: {
        code: ErrorCode.INTERNAL_ERROR,
        message:
          config.NODE_ENV === 'production'
            ? 'An unexpected internal server error occurred'
            : errorMessage,
        timestamp: new Date().toISOString(),
      },
    });
  });

  // Standard health check endpoint
  app.get('/health', async () => {
    return {
      status: 'ok',
      version: '0.1.0',
      environment: config.NODE_ENV,
      timestamp: new Date().toISOString(),
    };
  });

  // Register Core platform routes
  registerAuthRoutes(app, db, config);
  registerOrganizationRoutes(app, db, config);

  return app;
}
