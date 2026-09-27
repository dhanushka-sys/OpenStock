import { FastifyRequest, FastifyReply } from 'fastify';
import { AppError } from '@openstock/shared';

export function requireModule(moduleName: string) {
  return async function moduleGuard(request: FastifyRequest, _reply: FastifyReply) {
    if (!request.tenant) {
      throw AppError.internal('Tenant context must be resolved before checking module access');
    }

    if (!request.tenant.enabledModules.includes(moduleName)) {
      throw AppError.moduleDisabled(moduleName);
    }
  };
}
