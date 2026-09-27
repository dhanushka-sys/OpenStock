import { describe, it, expect } from 'vitest';
import { FastifyRequest, FastifyReply } from 'fastify';
import { requireModule } from '../src/core/modules/guard';
import { requirePermission, requireAnyPermission } from '../src/core/rbac/guard';
import { AppError, ErrorCode } from '@openstock/shared';

describe('Module & RBAC Guards', () => {
  const mockReply = {} as FastifyReply;

  it('allows access when module is enabled', async () => {
    const mockRequest = {
      tenant: {
        organizationId: 'org-1',
        userId: 'user-1',
        roles: ['staff'],
        permissions: ['inventory:read'],
        enabledModules: ['inventory', 'waste'],
      },
    } as unknown as FastifyRequest;

    const guard = requireModule('inventory');
    await expect(guard(mockRequest, mockReply)).resolves.not.toThrow();
  });

  it('throws 403 MODULE_DISABLED when module is not enabled', async () => {
    const mockRequest = {
      tenant: {
        organizationId: 'org-1',
        userId: 'user-1',
        roles: ['staff'],
        permissions: ['inventory:read'],
        enabledModules: ['inventory'],
      },
    } as unknown as FastifyRequest;

    const guard = requireModule('waste');
    try {
      await guard(mockRequest, mockReply);
      expect.unreachable('Should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).code).toBe(ErrorCode.MODULE_DISABLED);
      expect((err as AppError).statusCode).toBe(403);
    }
  });

  it('allows access when required permissions are present', async () => {
    const mockRequest = {
      tenant: {
        organizationId: 'org-1',
        userId: 'user-1',
        roles: ['admin'],
        permissions: ['inventory:read', 'inventory:write'],
        enabledModules: ['inventory'],
      },
    } as unknown as FastifyRequest;

    const guard = requirePermission('inventory:read', 'inventory:write');
    await expect(guard(mockRequest, mockReply)).resolves.not.toThrow();
  });

  it('throws 403 FORBIDDEN when user lacks required permission', async () => {
    const mockRequest = {
      tenant: {
        organizationId: 'org-1',
        userId: 'user-1',
        roles: ['viewer'],
        permissions: ['inventory:read'],
        enabledModules: ['inventory'],
      },
    } as unknown as FastifyRequest;

    const guard = requirePermission('inventory:write');
    try {
      await guard(mockRequest, mockReply);
      expect.unreachable('Should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).code).toBe(ErrorCode.FORBIDDEN);
      expect((err as AppError).statusCode).toBe(403);
    }
  });

  it('requireAnyPermission allows access if at least one permission matches', async () => {
    const mockRequest = {
      tenant: {
        organizationId: 'org-1',
        userId: 'user-1',
        roles: ['manager'],
        permissions: ['inventory:read'],
        enabledModules: ['inventory'],
      },
    } as unknown as FastifyRequest;

    const guard = requireAnyPermission('inventory:write', 'inventory:read');
    await expect(guard(mockRequest, mockReply)).resolves.not.toThrow();
  });
});
