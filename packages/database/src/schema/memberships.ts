import { pgTable, uuid, boolean, uniqueIndex } from 'drizzle-orm/pg-core';
import { commonColumns } from './common';
import { organizations } from './organizations';
import { users } from './users';
import { roles } from './roles';

export const organizationMembers = pgTable(
  'organization_members',
  {
    ...commonColumns,
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    roleId: uuid('role_id')
      .references(() => roles.id, { onDelete: 'restrict' })
      .notNull(),
    isActive: boolean('is_active').default(true).notNull(),
  },
  table => [uniqueIndex('org_user_idx').on(table.organizationId, table.userId)],
);

export type OrganizationMember = typeof organizationMembers.$inferSelect;
export type NewOrganizationMember = typeof organizationMembers.$inferInsert;
