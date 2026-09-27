import { TenantContext } from '@openstock/shared';

export interface AuthUser {
  id: string;
  email: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    user?: AuthUser;
    tenant?: TenantContext;
  }
}
