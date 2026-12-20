import { mkdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { connect, migrationsFolder, type Db } from './postgres.js'
import * as schema from './schema.js'

export { schema, type Db }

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
    const database = connect(databaseUrl)
    await database.migrate()
    return database
  }
  if (pgliteDir !== 'memory') mkdirSync(pgliteDir, { recursive: true })
  const client = new PGlite(pgliteDir === 'memory' ? undefined : pgliteDir)
  const db = drizzle(client, { schema })
  await migrate(db, { migrationsFolder: migrationsFolder() })
  return { db: db as unknown as Db, close: () => client.close() }
}
