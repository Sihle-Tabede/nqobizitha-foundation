/*
 * Deletes what nobody needs any more, so personal details don't pile up: sessions and links
 * that have run out, old counts of wrong passwords, emails sent a while ago, and uploaded photos
 * nothing uses.
 */
import { and, eq, lt, ne, or, sql } from 'drizzle-orm'
import { MEDIA_PATH } from '../../shared/contentRules.js'
import type { Db } from './db/postgres.js'
import { content, emailOutbox, emailTokens, media, rateLimits, sessions, signInFailures } from './db/schema.js'
import { limits } from './sessions.js'

const DAY = 24 * 3600_000
export const KEEP_EMAILS = 30 * DAY
export const KEEP_UNUSED_PHOTOS = 7 * DAY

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
  await db.delete(rateLimits).where(lt(rateLimits.resetsAt, now))
  // Sent or given up on, either way.
  await db.delete(emailOutbox).where(lt(emailOutbox.createdAt, before(KEEP_EMAILS)))
  const address = sql`${MEDIA_PATH}::text || ${media.id}`
  await db.delete(media).where(
    and(
      lt(media.createdAt, before(KEEP_UNUSED_PHOTOS)),
      sql`not exists (select 1 from ${content} where ${content.draft}->>'image' = ${address} or ${content.published}->>'image' = ${address})`,
    ),
  )
}
