import { FastifyRequest, FastifyReply } from 'fastify';
import { AppError } from '@openstock/shared';
import { verifyJwt } from './tokens';
import { Config } from '../../infrastructure/config';

export function createAuthMiddleware(config: Config) {
  return async function authenticate(request: FastifyRequest, _reply: FastifyReply) {
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw AppError.unauthorized('Authentication token missing or invalid');
    }

    const token = authHeader.substring(7).trim();
    if (!token) {
      throw AppError.unauthorized('Authentication token missing');
    }

    const payload = verifyJwt(token, config.JWT_SECRET);
    request.user = {
      id: payload.sub,
      email: payload.email,
    };
  };
}
