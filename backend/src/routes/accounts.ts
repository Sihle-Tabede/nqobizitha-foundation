/*
 * Accounts (docs/api-contract.md, sections 3 to 5): Argon2id passwords, records in the
 * database, encrypted authenticator secrets and an audit log. The website's own tests
 * (src/test/accounts.test.jsx) sign in through these routes.
 */
import { and, eq, sql } from 'drizzle-orm'
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import {
  checkEmail,
  checkName,
  cleanCode,
  looksLikeCode,
  normaliseEmail,
  PASSWORD_MAX,
} from '../../../shared/accountRules.js'
import { signedIn, type AppContext } from '../app.js'
import { audit } from '../audit.js'
import type { Db } from '../db/postgres.js'
import { accounts, emailTokens, sessions, signInFailures } from '../db/schema.js'
import { emails, queueEmail, recentEmailsTo } from '../email.js'
import { check, fail, invalid, readBody, text } from '../lib/errors.js'
import { newPasswordProblem } from '../lib/passwordCheck.js'
import {
  appUri,
  checkAppCode,
  decrypt,
  encrypt,
  hashPassword,
  newAppSecret,
  newId,
  newRecoveryCodes,
  newToken,
  passwordMatches,
  recoveryHash,
  sha256,
} from '../lib/security.js'
import {
  clearSessionCookie,
  endSession,
  endSessionsOf,
  isStaff,
  publicAccount,
  startSession,
  type Account,
  type Session,
} from '../sessions.js'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
export const accountLimits = Object.freeze({
  verifyLink: 24 * HOUR,
  resetLink: HOUR,
  staffWelcomeLink: 24 * HOUR,
  failedSignIns: 5,
  failedSignInWindow: 15 * MINUTE,
  wrongCodes: 5,
  emailsPerAddressPerHour: 3,
})

// The privacy notice people accept when they join. Change it when the notice changes.
export const PRIVACY_VERSION = '2026-12-18'

// Per IP address, on top of the limits per email address. High enough for a school or a
// phone network, where many people share one address.
const perIp = (max: number, timeWindow: number) => ({ config: { rateLimit: { max, timeWindow } } })
const emailSending = perIp(20, HOUR)
const signingIn = perIp(60, 15 * MINUTE)

const checkEmailLater = { status: 'check_email' }

/** A link for an email, valid once. Returns the token for the link; the table keeps its hash. */
export async function makeLink(db: Db, kind: 'verify' | 'reset', accountId: string, lifetime: number, now: Date) {
  const token = newToken()
  await db.insert(emailTokens).values({
    tokenHash: sha256(token),
    kind,
    accountId,
    expiresAt: new Date(now.getTime() + lifetime),
  })
  return token
}

/** Uses up a link. Returns its account, or null when it is unknown, used or out of date. */
async function spendLink(db: Db, kind: string, token: unknown, now: Date) {
  if (typeof token !== 'string' || !token || token.length > 200) return null
  const [link] = await db
    .delete(emailTokens)
    .where(and(eq(emailTokens.tokenHash, sha256(token)), eq(emailTokens.kind, kind)))
    .returning()
  if (!link || link.expiresAt <= now) return null
  const [account] = await db.select().from(accounts).where(eq(accounts.id, link.accountId))
  return account?.active ? account : null
}

/** Queues an email unless this address had its share this hour. Says nothing either way. */
async function emailWithinLimit(db: Db, to: string, email: Parameters<typeof queueEmail>[2], now: Date) {
  if ((await recentEmailsTo(db, to, now)) >= accountLimits.emailsPerAddressPerHour) return
  await queueEmail(db, to, email, now)
}

const findByEmail = async (db: Db, email: string) =>
  (await db.select().from(accounts).where(eq(accounts.email, email)))[0] as Account | undefined

const findById = async (db: Db, id: string | null) =>
  id ? ((await db.select().from(accounts).where(eq(accounts.id, id)))[0] as Account | undefined) : undefined

const actorOf = (account: Account) => ({ id: account.id, roles: account.roles })

export async function accountRoutes(api: FastifyInstance, { db, config, now }: AppContext) {
  const passwordProblem = (password: unknown) =>
    newPasswordProblem(password, { checkBreaches: config.breachedPasswordCheck })

  /** Seconds to wait before this address may try another password, or 0. */
  async function waitBeforeSignIn(email: string, at: Date) {
    const [record] = await db.select().from(signInFailures).where(eq(signInFailures.email, email))
    if (!record) return 0
    const ends = record.firstAt.getTime() + accountLimits.failedSignInWindow
    if (ends <= at.getTime() || record.count < accountLimits.failedSignIns) return 0
    return Math.ceil((ends - at.getTime()) / 1000)
  }

  async function countFailure(email: string, at: Date) {
    const windowStart = new Date(at.getTime() - accountLimits.failedSignInWindow)
    await db
      .insert(signInFailures)
      .values({ email, count: 1, firstAt: at })
      .onConflictDoUpdate({
        target: signInFailures.email,
        set: {
          count: sql`case when ${signInFailures.firstAt} <= ${windowStart} then 1 else ${signInFailures.count} + 1 end`,
          firstAt: sql`case when ${signInFailures.firstAt} <= ${windowStart} then ${at} else ${signInFailures.firstAt} end`,
        },
      })
  }

  /**
   * Checks the signed-in person's own password, for changing it or closing the account:
   * 5 wrong ones in 15 minutes and they wait, so a borrowed session can't guess it.
   */
  async function checkOwnPassword(account: Account, password: string, field: string) {
    const key = `account:${account.id}`
    const at = now()
    const wait = await waitBeforeSignIn(key, at)
    if (wait) throw fail(429, 'rate_limited', { retryAfterSeconds: wait })
    if (!(await passwordMatches(password, account.passwordHash))) {
      await countFailure(key, at)
      throw invalid({ [field]: 'incorrect' })
    }
    await db.delete(signInFailures).where(eq(signInFailures.email, key))
  }

  /** Ends the step's session and starts the signed-in one. */
  async function finishSignIn(request: FastifyRequest, reply: FastifyReply, account: Account, at: Date, extra = {}) {
    await endSession(db, request.found.session)
    const session = await startSession(db, reply, config, at, { account, stage: 'signed_in' })
    await audit(db, at, { action: 'account.signed_in', actor: actorOf(account), target: account.id, ip: request.ip })
    return { status: 'signed_in', user: publicAccount(account), csrfToken: session.csrfToken, ...extra }
  }

  /** The account behind a code-step session, or 401 mfa_expired. */
  async function codeStep(request: FastifyRequest, stage: 'mfa' | 'mfa_setup') {
    const session = request.found.session
    const account = session?.stage === stage ? await findById(db, session.accountId) : undefined
    if (!session || !account?.active) throw fail(401, 'mfa_expired')
    return { session, account }
  }

  /** Counts a wrong code. The fifth ends the step. */
  async function wrongCode(session: Session): Promise<never> {
    const [row] = await db
      .update(sessions)
      .set({ wrongCodes: sql`${sessions.wrongCodes} + 1` })
      .where(eq(sessions.idHash, session.idHash))
      .returning({ wrongCodes: sessions.wrongCodes })
    if (!row || row.wrongCodes >= accountLimits.wrongCodes) {
      await endSession(db, session)
      throw fail(401, 'mfa_expired')
    }
    throw fail(400, 'invalid_code')
  }

  api.get('/session', async (request, reply) => {
    const at = now()
    const { session, account, expired } = request.found
    if (!session) {
      // A visitor session, which carries the token the sign-in and sign-up forms need.
      const fresh = await startSession(db, reply, config, at, { stage: 'visitor' })
      return { user: null, csrfToken: fresh.csrfToken, expired }
    }
    return {
      user: account ? publicAccount(account) : null,
      csrfToken: session.csrfToken,
      expiresAt: account ? new Date(at.getTime() + request.sessionTimeLeft).toISOString() : null,
    }
  })

  api.post('/auth/sign-up', emailSending, async (request, reply) => {
    const values = readBody(request.body, ['name', 'email', 'password', 'acceptPrivacyNotice'])
    check({
      name: checkName(values.name),
      email: checkEmail(values.email),
      password: await passwordProblem(values.password),
      acceptPrivacyNotice: values.acceptPrivacyNotice === true ? '' : 'missing',
    })
    const at = now()
    const email = normaliseEmail(values.email)
    // Hashed either way, so a known address takes as long as a new one.
    const passwordHash = await hashPassword(text(values.password))
    await db.transaction(async tx => {
      const existing = await findByEmail(tx, email)
      if (existing) {
        // The same answer as for a new address, so nobody can find out who has an account.
        await emailWithinLimit(tx, email, emails.alreadyJoined(), at)
        return
      }
      const id = newId('acc')
      const name = text(values.name).trim()
      await tx.insert(accounts).values({
        id,
        name,
        email,
        passwordHash,
        roles: ['member'],
        privacyAcceptedAt: at,
        privacyVersion: PRIVACY_VERSION,
        createdAt: at,
      })
      const token = await makeLink(tx, 'verify', id, accountLimits.verifyLink, at)
      await queueEmail(tx, email, emails.confirm(name, `/verify-email?token=${token}`), at)
      await audit(tx, at, { action: 'account.created', actor: { id, roles: ['member'] }, target: id, ip: request.ip })
    })
    return reply.status(202).send(checkEmailLater)
  })

  api.post('/auth/verify-email/resend', emailSending, async (request, reply) => {
    const values = readBody(request.body, ['email'])
    check({ email: checkEmail(values.email) })
    const at = now()
    await db.transaction(async tx => {
      const account = await findByEmail(tx, normaliseEmail(values.email))
      if (!account || account.emailVerifiedAt || !account.active) return
      const token = await makeLink(tx, 'verify', account.id, accountLimits.verifyLink, at)
      await emailWithinLimit(tx, account.email, emails.confirm(account.name, `/verify-email?token=${token}`), at)
    })
    return reply.status(202).send(checkEmailLater)
  })

  api.post('/auth/verify-email', async request => {
    const values = readBody(request.body, ['token'])
    const at = now()
    const account = await spendLink(db, 'verify', values.token, at)
    if (!account) throw fail(400, 'link_expired')
    if (!account.emailVerifiedAt) {
      await db.update(accounts).set({ emailVerifiedAt: at }).where(eq(accounts.id, account.id))
      await audit(db, at, { action: 'account.email_confirmed', actor: actorOf(account), target: account.id, ip: request.ip })
    }
    return { status: 'verified' }
  })

  api.post('/auth/sign-in', signingIn, async (request, reply) => {
    const values = readBody(request.body, ['email', 'password'])
    const password = text(values.password)
    if (!text(values.email) || !password) {
      throw invalid({
        ...(!text(values.email) ? { email: 'missing' } : {}),
        ...(!password ? { password: 'missing' } : {}),
      })
    }
    // Far longer than any password we accept: don't spend time hashing it.
    if ([...password].length > PASSWORD_MAX * 4) throw fail(401, 'invalid_credentials')
    const at = now()
    const email = normaliseEmail(values.email)
    const wait = await waitBeforeSignIn(email, at)
    if (wait) throw fail(429, 'rate_limited', { retryAfterSeconds: wait })

    const found = await findByEmail(db, email)
    const account = found?.active ? found : undefined
    // Checked even with no account (against a throwaway hash), so both take the same time.
    if (!(await passwordMatches(password, account?.passwordHash)) || !account) {
      await countFailure(email, at)
      throw fail(401, 'invalid_credentials')
    }
    await db.delete(signInFailures).where(eq(signInFailures.email, email))
    if (!account.emailVerifiedAt) throw fail(403, 'email_not_verified')

    if (account.totpSecret) {
      await endSession(db, request.found.session)
      const session = await startSession(db, reply, config, at, { account, stage: 'mfa' })
      return { status: 'mfa_required', csrfToken: session.csrfToken }
    }
    if (isStaff(account.roles)) {
      const secret = newAppSecret()
      await endSession(db, request.found.session)
      const session = await startSession(db, reply, config, at, {
        account,
        stage: 'mfa_setup',
        pendingTotpSecret: encrypt(secret, config.encryptionKey),
      })
      return {
        status: 'mfa_setup_required',
        csrfToken: session.csrfToken,
        setup: { secret, otpauthUri: appUri(secret, account.email) },
      }
    }
    return finishSignIn(request, reply, account, at)
  })

  api.post('/auth/mfa/verify', signingIn, async (request, reply) => {
    const values = readBody(request.body, ['code', 'recoveryCode'])
    const at = now()
    const { session, account } = await codeStep(request, 'mfa')

    const recovery = text(values.recoveryCode).trim()
    if (recovery) {
      const hash = recoveryHash(recovery)
      // Removes the code only if it is still there, so it works once even if sent twice at once.
      const [used] = await db
        .update(accounts)
        .set({ recoveryCodes: sql`array_remove(${accounts.recoveryCodes}, ${hash})` })
        .where(and(eq(accounts.id, account.id), sql`${hash} = any(${accounts.recoveryCodes})`))
        .returning({ left: accounts.recoveryCodes })
      if (!used) return wrongCode(session)
      await audit(db, at, {
        action: 'account.recovery_code_used',
        actor: actorOf(account),
        target: account.id,
        detail: { codesLeft: used.left.length },
        ip: request.ip,
      })
      return finishSignIn(request, reply, account, at)
    }

    if (!looksLikeCode(values.code)) throw invalid({ code: 'invalid' })
    const secret = decrypt(account.totpSecret ?? '', config.encryptionKey)
    const step = checkAppCode(secret, cleanCode(values.code), at, account.totpLastStep)
    if (step === null) return wrongCode(session)
    // Records the step only if no later one was used meanwhile, so each code works once.
    const [taken] = await db
      .update(accounts)
      .set({ totpLastStep: step })
      .where(
        and(
          eq(accounts.id, account.id),
          sql`(${accounts.totpLastStep} is null or ${accounts.totpLastStep} < ${step})`,
        ),
      )
      .returning({ id: accounts.id })
    if (!taken) return wrongCode(session)
    return finishSignIn(request, reply, account, at)
  })

  api.post('/auth/mfa/setup/confirm', signingIn, async (request, reply) => {
    const values = readBody(request.body, ['code'])
    const at = now()
    const { session, account } = await codeStep(request, 'mfa_setup')
    if (!looksLikeCode(values.code)) throw invalid({ code: 'invalid' })
    const secret = decrypt(session.pendingTotpSecret ?? '', config.encryptionKey)
    const step = checkAppCode(secret, cleanCode(values.code), at)
    if (step === null) return wrongCode(session)
    const recoveryCodes = newRecoveryCodes()
    await db
      .update(accounts)
      .set({
        totpSecret: encrypt(secret, config.encryptionKey),
        totpLastStep: step,
        recoveryCodes: recoveryCodes.map(recoveryHash),
      })
      .where(eq(accounts.id, account.id))
    await audit(db, at, { action: 'account.two_step_set_up', actor: actorOf(account), target: account.id, ip: request.ip })
    return finishSignIn(request, reply, account, at, { recoveryCodes })
  })

  api.post('/auth/sign-out', async (request, reply) => {
    const { session, account } = request.found
    await endSession(db, session)
    if (account) {
      await audit(db, now(), { action: 'account.signed_out', actor: actorOf(account), target: account.id, ip: request.ip })
    }
    clearSessionCookie(reply, config)
    return reply.status(204).send()
  })

  api.post('/auth/sign-out-everywhere', async (request, reply) => {
    const account = signedIn(request)
    await endSessionsOf(db, account.id)
    await audit(db, now(), { action: 'account.signed_out_everywhere', actor: actorOf(account), target: account.id, ip: request.ip })
    clearSessionCookie(reply, config)
    return reply.status(204).send()
  })

  api.post('/auth/password/forgot', emailSending, async (request, reply) => {
    const values = readBody(request.body, ['email'])
    check({ email: checkEmail(values.email) })
    const at = now()
    await db.transaction(async tx => {
      const account = await findByEmail(tx, normaliseEmail(values.email))
      if (!account?.active) return
      if ((await recentEmailsTo(tx, account.email, at)) >= accountLimits.emailsPerAddressPerHour) return
      const token = await makeLink(tx, 'reset', account.id, accountLimits.resetLink, at)
      await queueEmail(tx, account.email, emails.reset(`/reset-password?token=${token}`), at)
    })
    return reply.status(202).send(checkEmailLater)
  })

  api.post('/auth/password/reset', async request => {
    const values = readBody(request.body, ['token', 'password'])
    check({ password: await passwordProblem(values.password) })
    const at = now()
    const passwordHash = await hashPassword(text(values.password))
    await db.transaction(async tx => {
      const account = await spendLink(tx, 'reset', values.token, at)
      if (!account) throw fail(400, 'link_expired')
      await tx
        .update(accounts)
        // Opening the link proved they can read the email.
        .set({ passwordHash, emailVerifiedAt: account.emailVerifiedAt ?? at })
        .where(eq(accounts.id, account.id))
      await tx.delete(emailTokens).where(and(eq(emailTokens.accountId, account.id), eq(emailTokens.kind, 'reset')))
      await endSessionsOf(tx, account.id)
      await queueEmail(tx, account.email, emails.passwordChanged(true), at)
      await audit(tx, at, { action: 'account.password_reset', actor: actorOf(account), target: account.id, ip: request.ip })
    })
    return { status: 'password_changed' }
  })

  api.patch('/account', async request => {
    const account = signedIn(request)
    const values = readBody(request.body, ['name'])
    check({ name: checkName(values.name) })
    const name = text(values.name).trim()
    const [updated] = await db.update(accounts).set({ name }).where(eq(accounts.id, account.id)).returning()
    await audit(db, now(), { action: 'account.name_changed', actor: actorOf(account), target: account.id, ip: request.ip })
    return { user: publicAccount(updated) }
  })

  api.post('/account/password', async (request, reply) => {
    const account = signedIn(request)
    const values = readBody(request.body, ['currentPassword', 'newPassword'])
    check({
      currentPassword: text(values.currentPassword) ? '' : 'missing',
      newPassword: await passwordProblem(values.newPassword),
    })
    await checkOwnPassword(account, text(values.currentPassword), 'currentPassword')
    const at = now()
    const passwordHash = await hashPassword(text(values.newPassword))
    await db.transaction(async tx => {
      await tx.update(accounts).set({ passwordHash }).where(eq(accounts.id, account.id))
      await endSessionsOf(tx, account.id)
      await queueEmail(tx, account.email, emails.passwordChanged(false), at)
      await audit(tx, at, { action: 'account.password_changed', actor: actorOf(account), target: account.id, ip: request.ip })
    })
    // A new session here; every other one has ended.
    const session = await startSession(db, reply, config, at, { account, stage: 'signed_in' })
    return { status: 'password_changed', csrfToken: session.csrfToken }
  })

  api.post('/account/close', async (request, reply) => {
    const account = signedIn(request)
    const values = readBody(request.body, ['password'])
    check({ password: text(values.password) ? '' : 'missing' })
    await checkOwnPassword(account, text(values.password), 'password')
    const at = now()
    await db.transaction(async tx => {
      // Sessions and links go with the account; nominations stay, without who sent them.
      await tx.delete(accounts).where(eq(accounts.id, account.id))
      await queueEmail(tx, account.email, emails.closed(), at)
      await audit(tx, at, { action: 'account.closed', actor: actorOf(account), target: account.id, ip: request.ip })
    })
    clearSessionCookie(reply, config)
    return { status: 'closed' }
  })
}
