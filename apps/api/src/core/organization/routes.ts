import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { Database, organizations } from '@openstock/database';
import { AppError } from '@openstock/shared';
import { createAuthMiddleware } from '../auth/middleware';
import { createTenantMiddleware } from '../tenant/middleware';
import { requirePermission } from '../rbac/guard';
import { recordAuditLog } from '../audit/auditService';
import { Config } from '../../infrastructure/config';

const updateModulesSchema = z.object({
  enabledModules: z.array(z.string().min(1)).min(1, 'At least one module must remain enabled'),
});

export function registerOrganizationRoutes(app: FastifyInstance, db: Database, config: Config) {
  const authenticate = createAuthMiddleware(config);
  const resolveTenant = createTenantMiddleware(db);

  // GET /api/v1/core/organization
  app.get(
    '/api/v1/core/organization',
    { preHandler: [authenticate, resolveTenant] },
    async request => {
      const [org] = await db
        .select({
          id: organizations.id,
          name: organizations.name,
          slug: organizations.slug,
          enabledModules: organizations.enabledModules,
          settings: organizations.settings,
          createdAt: organizations.createdAt,
          updatedAt: organizations.updatedAt,
        })
        .from(organizations)
        .where(eq(organizations.id, request.tenant!.organizationId))
        .limit(1);

      if (!org) {
        throw AppError.notFound('Organization not found');
      }

      return {
        organization: org,
        userRole: request.tenant!.roles[0],
        userPermissions: request.tenant!.permissions,
      };
    },
  );

  // PATCH /api/v1/core/organization/modules
  app.patch(
    '/api/v1/core/organization/modules',
    {
      preHandler: [authenticate, resolveTenant, requirePermission('org:manage_modules')],
    },
    async (request, reply) => {
      const parseResult = updateModulesSchema.safeParse(request.body);
      if (!parseResult.success) {
        throw AppError.validation('Validation error', parseResult.error.flatten().fieldErrors);
      }

      const { enabledModules } = parseResult.data;

      const [updatedOrg] = await db
        .update(organizations)
        .set({
          enabledModules,
          updatedAt: new Date(),
        })
        .where(eq(organizations.id, request.tenant!.organizationId))
        .returning({
          id: organizations.id,
          name: organizations.name,
          slug: organizations.slug,
          enabledModules: organizations.enabledModules,
        });

      if (!updatedOrg) {
        throw AppError.notFound('Organization not found');
      }

      await recordAuditLog(db, {
        organizationId: request.tenant!.organizationId,
        actorId: request.tenant!.userId,
        action: 'organization.modules_updated',
        resourceType: 'organization',
        resourceId: updatedOrg.id,
        metadata: { enabledModules },
      });

      return reply.send({
        organization: updatedOrg,
      });
    },
  );
}
