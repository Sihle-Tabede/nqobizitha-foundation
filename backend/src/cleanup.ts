/*
 * Deletes what nobody needs any more, so personal details don't pile up: sessions and links
 * that have run out, old counts of wrong passwords, and emails sent a while ago.
 */
import { and, eq, lt, ne, or } from 'drizzle-orm'
import type { Db } from './db/index.js'
import { emailOutbox, emailTokens, sessions, signInFailures } from './db/schema.js'
import { limits } from './sessions.js'

const DAY = 24 * 3600_000
export const KEEP_EMAILS = 30 * DAY

export async function cleanUp(db: Db, now: Date) {
  const before = (ms: number) => new Date(now.getTime() - ms)
  await db.delete(sessions).where(
    or(
      and(ne(sessions.stage, 'signed_in'), lt(sessions.lastSeenAt, before(limits.visitorIdle))),
      and(eq(sessions.stage, 'signed_in'), lt(sessions.lastSeenAt, before(limits.memberIdle))),
      lt(sessions.createdAt, before(limits.memberLifetime)),
    ),
  )
  await db.delete(emailTokens).where(lt(emailTokens.expiresAt, now))
  await db.delete(signInFailures).where(lt(signInFailures.firstAt, before(DAY)))
  // Sent or given up on, either way.
  await db.delete(emailOutbox).where(lt(emailOutbox.createdAt, before(KEEP_EMAILS)))
}
