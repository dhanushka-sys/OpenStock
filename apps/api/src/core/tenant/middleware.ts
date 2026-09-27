import { FastifyRequest, FastifyReply } from 'fastify';
import { eq, and } from 'drizzle-orm';
import {
  Database,
  organizationMembers,
  organizations,
  roles,
  rolePermissions,
  permissions,
} from '@openstock/database';
import { AppError, TenantContext } from '@openstock/shared';

export function createTenantMiddleware(db: Database) {
  return async function resolveTenant(request: FastifyRequest, _reply: FastifyReply) {
    if (!request.user) {
      throw AppError.unauthorized('Authentication required before resolving organization');
    }

    const orgIdHeader = request.headers['x-organization-id'];
    const organizationId = Array.isArray(orgIdHeader) ? orgIdHeader[0] : orgIdHeader;

    if (!organizationId) {
      throw AppError.validation('Missing required header: x-organization-id');
    }

    // 1. Verify organization exists and is active
    const [org] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.id, organizationId))
      .limit(1);

    if (!org) {
      throw AppError.notFound('Organization not found');
    }

    // 2. Verify active membership
    const [membership] = await db
      .select({
        memberId: organizationMembers.id,
        roleId: organizationMembers.roleId,
        isActive: organizationMembers.isActive,
        roleName: roles.name,
      })
      .from(organizationMembers)
      .innerJoin(roles, eq(organizationMembers.roleId, roles.id))
      .where(
        and(
          eq(organizationMembers.organizationId, organizationId),
          eq(organizationMembers.userId, request.user.id),
          eq(organizationMembers.isActive, true),
        ),
      )
      .limit(1);

    if (!membership) {
      throw AppError.forbidden('You are not an active member of this organization');
    }

    // 3. Resolve role permissions
    const permissionRows = await db
      .select({ code: permissions.code })
      .from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(rolePermissions.roleId, membership.roleId));

    const permissionCodes = permissionRows.map(p => p.code);

    const context: TenantContext = {
      organizationId: org.id,
      userId: request.user.id,
      roles: [membership.roleName],
      permissions: permissionCodes,
      enabledModules: org.enabledModules,
    };

    request.tenant = context;
  };
}
