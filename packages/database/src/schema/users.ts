import { pgTable, text, varchar, boolean } from 'drizzle-orm/pg-core';
import { commonColumns } from './common';

export const users = pgTable('users', {
  ...commonColumns,
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
