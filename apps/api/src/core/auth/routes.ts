import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import {
  Database,
  users,
  organizations,
  roles,
  permissions,
  rolePermissions,
  organizationMembers,
} from '@openstock/database';
import { AppError } from '@openstock/shared';
import { hashPassword, verifyPassword } from './password';
import { signJwt } from './tokens';
import { recordAuditLog } from '../audit/auditService';
import { Config } from '../../infrastructure/config';
import { createAuthMiddleware } from './middleware';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  organizationName: z.string().min(2, 'Organization name must be at least 2 characters'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, 'Password is required'),
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function registerAuthRoutes(app: FastifyInstance, db: Database, config: Config) {
  const authenticate = createAuthMiddleware(config);

  // POST /api/v1/auth/register
  app.post('/api/v1/auth/register', async (request, reply) => {
    const parseResult = registerSchema.safeParse(request.body);
    if (!parseResult.success) {
      throw AppError.validation('Validation error', parseResult.error.flatten().fieldErrors);
    }

    const { email, password, firstName, lastName, organizationName } = parseResult.data;

    // Check email uniqueness
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing) {
      throw AppError.conflict('A user with this email address already exists');
    }

    const passwordHash = await hashPassword(password);
    const orgSlug = `${slugify(organizationName)}-${Math.random().toString(36).substring(2, 7)}`;

    // Create organization, user, role, and membership in database
    const [org] = await db
      .insert(organizations)
      .values({
        name: organizationName,
        slug: orgSlug,
        enabledModules: ['inventory'],
      })
      .returning();

    if (!org) {
      throw AppError.internal('Failed to create organization');
    }

    const [user] = await db
      .insert(users)
      .values({
        email,
        passwordHash,
        firstName,
        lastName,
      })
      .returning();

    if (!user) {
      throw AppError.internal('Failed to create user');
    }

    // Create Admin role for this organization
    const [adminRole] = await db
      .insert(roles)
      .values({
        organizationId: org.id,
        name: 'admin',
        description: 'Organization Administrator with full access',
        isSystem: true,
      })
      .returning();

    if (!adminRole) {
      throw AppError.internal('Failed to create admin role');
    }

    // Default permissions setup for core and modules
    const defaultPermissions = [
      { code: 'org:admin', module: 'core', description: 'Full organization administration' },
      { code: 'org:manage_modules', module: 'core', description: 'Enable or disable modules' },
      { code: 'inventory:read', module: 'inventory', description: 'View stock and products' },
      {
        code: 'inventory:write',
        module: 'inventory',
        description: 'Receive, adjust, and move stock',
      },
      { code: 'waste:read', module: 'waste', description: 'View waste logs' },
      { code: 'waste:write', module: 'waste', description: 'Record waste and spoilage' },
    ];

    for (const perm of defaultPermissions) {
      const [existingPerm] = await db
        .select()
        .from(permissions)
        .where(eq(permissions.code, perm.code))
        .limit(1);

      let permId = existingPerm?.id;
      if (!permId) {
        const [insertedPerm] = await db
          .insert(permissions)
          .values(perm)
          .onConflictDoNothing()
          .returning();
        permId = insertedPerm?.id;
      }

      if (permId) {
        await db
          .insert(rolePermissions)
          .values({ roleId: adminRole.id, permissionId: permId })
          .onConflictDoNothing();
      }
    }

    // Assign membership
    await db.insert(organizationMembers).values({
      organizationId: org.id,
      userId: user.id,
      roleId: adminRole.id,
      isActive: true,
    });

    // Record audit event
    await recordAuditLog(db, {
      organizationId: org.id,
      actorId: user.id,
      action: 'user.registered',
      resourceType: 'user',
      resourceId: user.id,
      metadata: { email, organizationName },
    });

    const token = signJwt(
      {
        sub: user.id,
        email: user.email,
        activeOrgId: org.id,
      },
      config.JWT_SECRET,
    );

    return reply.status(201).send({
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
      organization: {
        id: org.id,
        name: org.name,
        slug: org.slug,
        enabledModules: org.enabledModules,
      },
    });
  });

  // POST /api/v1/auth/login
  app.post('/api/v1/auth/login', async (request, reply) => {
    const parseResult = loginSchema.safeParse(request.body);
    if (!parseResult.success) {
      throw AppError.validation('Validation error', parseResult.error.flatten().fieldErrors);
    }

    const { email, password } = parseResult.data;

    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    if (!user || !user.isActive) {
      throw AppError.unauthorized('Invalid email or password');
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      throw AppError.unauthorized('Invalid email or password');
    }

    // Fetch user organizations
    const memberships = await db
      .select({
        organizationId: organizations.id,
        organizationName: organizations.name,
        organizationSlug: organizations.slug,
        enabledModules: organizations.enabledModules,
        roleName: roles.name,
      })
      .from(organizationMembers)
      .innerJoin(organizations, eq(organizationMembers.organizationId, organizations.id))
      .innerJoin(roles, eq(organizationMembers.roleId, roles.id))
      .where(eq(organizationMembers.userId, user.id));

    if (memberships.length === 0) {
      throw AppError.forbidden('User does not belong to any active organizations');
    }

    const primaryOrg = memberships[0]!;

    const token = signJwt(
      {
        sub: user.id,
        email: user.email,
        activeOrgId: primaryOrg.organizationId,
      },
      config.JWT_SECRET,
    );

    return reply.send({
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
      organizations: memberships,
    });
  });

  // GET /api/v1/auth/me
  app.get('/api/v1/auth/me', { preHandler: [authenticate] }, async (request, reply) => {
    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        isActive: users.isActive,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, request.user!.id))
      .limit(1);

    if (!user) {
      throw AppError.notFound('User not found');
    }

    const memberships = await db
      .select({
        organizationId: organizations.id,
        organizationName: organizations.name,
        organizationSlug: organizations.slug,
        enabledModules: organizations.enabledModules,
        roleName: roles.name,
      })
      .from(organizationMembers)
      .innerJoin(organizations, eq(organizationMembers.organizationId, organizations.id))
      .innerJoin(roles, eq(organizationMembers.roleId, roles.id))
      .where(eq(organizationMembers.userId, user.id));

    return reply.send({
      user,
      organizations: memberships,
    });
  });
}
