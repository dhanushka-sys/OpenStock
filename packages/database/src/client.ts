import { drizzle, PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema/index.js';

export type Database = PostgresJsDatabase<typeof schema>;

export interface DatabaseConfig {
  connectionString?: string;
  maxConnections?: number;
}

export function createDatabaseClient(config: DatabaseConfig = {}): {
  db: Database;
  client: postgres.Sql;
} {
  const connectionString =
    config.connectionString ||
    process.env.DATABASE_URL ||
    'postgres://openstock:openstock_secret@localhost:5432/openstock_dev';

  const client = postgres(connectionString, {
    max: config.maxConnections ?? 10,
    onnotice: () => {},
  });

  const db = drizzle(client, { schema });

  return { db, client };
}
