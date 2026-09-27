import { FastifyRequest, FastifyReply } from 'fastify';
import { AppError } from '@openstock/shared';

export function requirePermission(...requiredPermissions: string[]) {
  return async function permissionGuard(request: FastifyRequest, _reply: FastifyReply) {
    if (!request.tenant) {
      throw AppError.internal('Tenant context must be resolved before checking permissions');
    }

    const hasAll = requiredPermissions.every(p => request.tenant!.permissions.includes(p));
    if (!hasAll) {
      throw AppError.forbidden(
        `Insufficient permissions. Required: ${requiredPermissions.join(', ')}`,
      );
    }
  };
}

export function requireAnyPermission(...permissionsList: string[]) {
  return async function anyPermissionGuard(request: FastifyRequest, _reply: FastifyReply) {
    if (!request.tenant) {
      throw AppError.internal('Tenant context must be resolved before checking permissions');
    }

    const hasAny = permissionsList.some(p => request.tenant!.permissions.includes(p));
    if (!hasAny) {
      throw AppError.forbidden(
        `Insufficient permissions. At least one required: ${permissionsList.join(', ')}`,
      );
    }
  };
}
