import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite'
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator'
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres'
import { migrate as migratePg } from 'drizzle-orm/node-postgres/migrator'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import pg from 'pg'
import * as schema from './schema.js'

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>
export { schema }

// backend/drizzle, from both src/db/ (development) and dist/ (a build).
const migrationsFolder = fileURLToPath(
  new URL(import.meta.url.includes('/dist/') ? '../drizzle' : '../../drizzle', import.meta.url),
)

/**
 * Opens the database and brings its tables up to date.
 * `databaseUrl` for PostgreSQL; otherwise PGlite in `pgliteDir` ('memory' keeps nothing).
 */
export async function openDatabase({
  databaseUrl,
  pgliteDir = 'memory',
}: {
  databaseUrl?: string
  pgliteDir?: string
}): Promise<{ db: Db; close: () => Promise<void> }> {
  if (databaseUrl) {
    const pool = new pg.Pool({ connectionString: databaseUrl, max: 10 })
    // PostgreSQL may close an idle connection (a restart, upkeep). The pool opens another when
    // one is needed; without this listener, the error would stop the whole server.
    pool.on('error', error => console.warn(`A database connection closed: ${error.message}`))
    const db = drizzlePg(pool, { schema })
    await migratePg(db, { migrationsFolder })
    return { db: db as unknown as Db, close: () => pool.end() }
  }
  if (pgliteDir !== 'memory') mkdirSync(pgliteDir, { recursive: true })
  const client = new PGlite(pgliteDir === 'memory' ? undefined : pgliteDir)
  const db = drizzlePglite(client, { schema })
  await migratePglite(db, { migrationsFolder })
  return { db: db as unknown as Db, close: () => client.close() }
}
