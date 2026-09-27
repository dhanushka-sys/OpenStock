import { pgTable, varchar, text, boolean, uuid } from 'drizzle-orm/pg-core';
import { commonColumns } from './common';
import { organizations } from './organizations';

export const roles = pgTable('roles', {
  ...commonColumns,
  organizationId: uuid('organization_id').references(() => organizations.id, {
    onDelete: 'cascade',
  }),
  name: varchar('name', { length: 50 }).notNull(),
  description: text('description'),
  isSystem: boolean('is_system').default(false).notNull(),
});

export type Role = typeof roles.$inferSelect;
export type NewRole = typeof roles.$inferInsert;
