/*
 * Sessions (docs/api-contract.md, section 2). The cookie holds a random id; the table keeps
 * only its hash. Every visitor gets a session for the CSRF token; signing in, passing the code
 * step and changing a password each start a new one.
 */
import { and, eq, ne } from 'drizzle-orm'
import type { Config } from './config.js'
import type { Db } from './db/index.js'
import { accounts, sessions } from './db/schema.js'
import { newToken, sha256 } from './lib/security.js'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
export const limits = Object.freeze({
  visitorIdle: 2 * HOUR,
  memberIdle: 7 * DAY,
  memberLifetime: 30 * DAY,
  staffIdle: 30 * MINUTE,
  staffLifetime: 12 * HOUR,
  codeStep: 5 * MINUTE,
})

export const STAFF_ROLES = [
  'content_editor',
  'awards_officer',
  'independent_reviewer',
  'results_officer',
  'approver',
  'administrator',
  'auditor',
] as const
export type Role = 'member' | (typeof STAFF_ROLES)[number]
export const isStaff = (roles: readonly string[]) => roles.some(role => (STAFF_ROLES as readonly string[]).includes(role))

export type Session = typeof sessions.$inferSelect
export type Account = typeof accounts.$inferSelect

/** How long the session has left, in milliseconds. */
export function timeLeft(session: Session, account: Account | null, now: Date) {
  const at = now.getTime()
  if (session.stage === 'mfa' || session.stage === 'mfa_setup') {
    return session.createdAt.getTime() + limits.codeStep - at
  }
  if (session.stage !== 'signed_in' || !account) {
    return session.lastSeenAt.getTime() + limits.visitorIdle - at
  }
  const staff = isStaff(account.roles)
  const idle = staff ? limits.staffIdle : limits.memberIdle
  const lifetime = staff ? limits.staffLifetime : limits.memberLifetime
  return Math.min(session.lastSeenAt.getTime() + idle, session.createdAt.getTime() + lifetime) - at
}

export type Found = {
  session: Session | null
  // The signed-in account, only once every step of signing in is done.
  account: Account | null
  // The cookie belonged to a signed-in session that has run out.
  expired: boolean
}

/** The session behind the cookie, if it is still live. */
export async function findSession(db: Db, cookie: string | undefined, now: Date): Promise<Found> {
  if (!cookie) return { session: null, account: null, expired: false }
  const [row] = await db
    .select({ session: sessions, account: accounts })
    .from(sessions)
    .leftJoin(accounts, eq(accounts.id, sessions.accountId))
    .where(eq(sessions.idHash, sha256(cookie)))
  if (!row) return { session: null, account: null, expired: false }
  const { session, account } = row
  const inactive = account && !account.active
  if (timeLeft(session, account, now) <= 0 || inactive) {
    await db.delete(sessions).where(eq(sessions.idHash, session.idHash))
    return { session: null, account: null, expired: session.stage === 'signed_in' }
  }
  await db.update(sessions).set({ lastSeenAt: now }).where(eq(sessions.idHash, session.idHash))
  const fresh = { ...session, lastSeenAt: now }
  return { session: fresh, account: session.stage === 'signed_in' ? account : null, expired: false }
}

// Any Fastify reply, whatever server it came from.
type CookieReply = {
  setCookie: (name: string, value: string, options: object) => unknown
  clearCookie: (name: string, options: object) => unknown
}

export function setSessionCookie(reply: CookieReply, config: Config, id: string, maxAgeMs: number) {
  reply.setCookie(config.cookieName, id, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: config.cookieSecure,
    maxAge: Math.max(0, Math.round(maxAgeMs / 1000)),
  })
}

export function clearSessionCookie(reply: CookieReply, config: Config) {
  reply.clearCookie(config.cookieName, { path: '/', httpOnly: true, sameSite: 'lax', secure: config.cookieSecure })
}

/** Starts a session, sets its cookie and returns it. */
export async function startSession(
  db: Db,
  reply: CookieReply,
  config: Config,
  now: Date,
  { account = null, stage, pendingTotpSecret = null }: { account?: Account | null; stage: string; pendingTotpSecret?: string | null },
) {
  const id = newToken()
  const [session] = await db
    .insert(sessions)
    .values({
      idHash: sha256(id),
      accountId: account?.id ?? null,
      stage,
      csrfToken: newToken(),
      pendingTotpSecret,
      createdAt: now,
      lastSeenAt: now,
    })
    .returning()
  setSessionCookie(reply, config, id, timeLeft(session, account, now))
  return session
}

export const endSession = (db: Db, session: Session | null) =>
  session ? db.delete(sessions).where(eq(sessions.idHash, session.idHash)) : Promise.resolve()

/** Ends every session of an account, except `keep` when given. */
export function endSessionsOf(db: Db, accountId: string, keep?: Session | null) {
  return db
    .delete(sessions)
    .where(keep ? and(eq(sessions.accountId, accountId), ne(sessions.idHash, keep.idHash)) : eq(sessions.accountId, accountId))
}

export const publicAccount = (account: Account) => ({
  id: account.id,
  name: account.name,
  email: account.email,
  roles: [...account.roles],
})
