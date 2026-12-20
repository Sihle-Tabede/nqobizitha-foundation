/*
 * A real PostgreSQL database. Apart from index.ts so that Netlify's copy of the API leaves
 * PGlite, the development database, out of its download.
 */
import { fileURLToPath } from 'node:url'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import pg from 'pg'
import * as schema from './schema.js'

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>

/** backend/drizzle, from both src/db/ (development) and dist/ (a build). */
export const migrationsFolder = () =>
  fileURLToPath(new URL(import.meta.url.includes('/dist/') ? '../drizzle' : '../../drizzle', import.meta.url))

export function connect(databaseUrl: string, options: pg.PoolConfig = { max: 10 }) {
  const pool = new pg.Pool({ connectionString: databaseUrl, ...options })
  // PostgreSQL may close an idle connection (a restart, upkeep). The pool opens another when
  // one is needed; without this listener, the error would stop the whole server.
  pool.on('error', error => console.warn(`A database connection closed: ${error.message}`))
  const db = drizzle(pool, { schema })
  return {
    db: db as unknown as Db,
    close: () => pool.end(),
    /** Brings the tables up to date. */
    migrate: () => migrate(db, { migrationsFolder: migrationsFolder() }),
  }
}
