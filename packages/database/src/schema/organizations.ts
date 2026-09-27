import { pgTable, text, varchar, jsonb } from 'drizzle-orm/pg-core';
import { commonColumns } from './common';

export const organizations = pgTable('organizations', {
  ...commonColumns,
  name: text('name').notNull(),
  slug: varchar('slug', { length: 100 }).notNull().unique(),
  enabledModules: jsonb('enabled_modules').$type<string[]>().default(['inventory']).notNull(),
  settings: jsonb('settings').$type<Record<string, unknown>>().default({}).notNull(),
});

export type Organization = typeof organizations.$inferSelect;
export type NewOrganization = typeof organizations.$inferInsert;
