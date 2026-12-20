/*
 * Starts the real API (../backend) for the website's tests: an empty database in memory, on a
 * free port, before any test file runs. The account tests point the website's fetch() at it
 * (see apiClient.js), so they check that the website and the API understand each other.
 *
 * It adds a few routes under /__test that only exist here, never in the API itself: to empty
 * the database between tests, add people, read the emails waiting to go out, open
 * nominations, end sessions and work out the code an authenticator app would show.
 * Needs the API's packages: `npm install` in ../backend.
 */
import { randomBytes } from 'node:crypto'
import { buildApp } from '../../../backend/src/app.ts'
import { readConfig } from '../../../backend/src/config.ts'
import { openDatabase } from '../../../backend/src/db/index.ts'
import { accounts, emailOutbox, sessions, settings } from '../../../backend/src/db/schema.ts'
import {
  decrypt,
  encrypt,
  hashPassword,
  newAppSecret,
  newId,
} from '../../../backend/src/lib/security.ts'
import { asc, eq, sql } from '../../../backend/node_modules/drizzle-orm/index.js'
import { generateSync } from '../../../backend/node_modules/otplib/dist/index.js'

// Test files run at the same time, so each one that empties the database has an API of its own.
export default async function startApis({ provide }) {
  const stops = [await startApi(provide, 'apiOrigin'), await startApi(provide, 'adminApiOrigin')]
  return () => Promise.all(stops.map(stop => stop()))
}

async function startApi(provide, name) {
  const config = readConfig({
    NODE_ENV: 'test',
    DATA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    BREACHED_PASSWORD_CHECK: 'false',
  })
  const { db, close } = await openDatabase({ pgliteDir: 'memory' })
  const app = await buildApp({ db, config, rateLimits: false })

  app.post('/__test/reset', async () => {
    await db.execute(
      sql`truncate accounts, sessions, email_tokens, sign_in_failures, email_outbox, nominations, settings, audit_log, content, media restart identity cascade`,
    )
    return { ok: true }
  })

  // A confirmed account, with an authenticator app already set up when `withApp`.
  app.post('/__test/accounts', async request => {
    const { name, email, password, roles = ['member'], withApp = false } = request.body
    await db.insert(accounts).values({
      id: newId('acc'),
      name,
      email,
      emailVerifiedAt: new Date(),
      passwordHash: await hashPassword(password),
      roles,
      totpSecret: withApp ? encrypt(newAppSecret(), config.encryptionKey) : null,
      createdAt: new Date(),
    })
    return { ok: true }
  })

  // The code the person's app would show now: from their app, or the one they're setting up.
  app.post('/__test/code', async request => {
    const [account] = await db.select().from(accounts).where(eq(accounts.email, request.body.email))
    let sealed = account?.totpSecret
    if (!sealed && account) {
      const [setup] = await db.select().from(sessions).where(eq(sessions.accountId, account.id))
      sealed = setup?.pendingTotpSecret
    }
    if (!sealed) return { code: null }
    return { code: generateSync({ secret: decrypt(sealed, config.encryptionKey) }) }
  })

  app.get('/__test/emails', async () => ({
    emails: await db.select().from(emailOutbox).orderBy(asc(emailOutbox.id)),
  }))

  app.get('/__test/accounts', async () => ({
    emails: (await db.select({ email: accounts.email }).from(accounts)).map(row => row.email),
  }))

  app.post('/__test/nominations', async request => {
    const value = request.body.open
      ? {
          opensAt: new Date(Date.now() - 60_000).toISOString(),
          closesAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
        }
      : { opensAt: null, closesAt: null }
    await db
      .insert(settings)
      .values({ key: 'nominations', value })
      .onConflictDoUpdate({ target: settings.key, set: { value } })
    return { ok: true }
  })

  app.post('/__test/end-sessions', async () => {
    await db.delete(sessions)
    return { ok: true }
  })

  await app.listen({ host: '127.0.0.1', port: 0 })
  const { port } = app.server.address()
  provide(name, `http://127.0.0.1:${port}`)

  return async () => {
    await app.close()
    await close()
  }
}
