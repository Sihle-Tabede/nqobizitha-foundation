import { eq, sql } from 'drizzle-orm'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { accounts, auditLog, sessions } from '../src/db/schema.js'
import { limits } from '../src/sessions.js'
import { addAccount, appCode, emailsTo, lastEmailTo, signIn, startApi, storedSecret } from './helpers.js'

let api: Awaited<ReturnType<typeof startApi>>
beforeEach(async () => {
  api = await startApi()
})
afterEach(async () => {
  await api.close()
})

const joiner = { name: 'Sample Person', email: 'sample@example.org', password: 'correct horse battery', acceptPrivacyNotice: true }

describe('sessions and the CSRF token', () => {
  it('gives a visitor a token and an HttpOnly cookie, and never caches', async () => {
    const person = api.browser()
    const answer = await person.get('/session')
    expect(answer.status).toBe(200)
    expect(answer.body).toMatchObject({ user: null, expired: false })
    expect(answer.body.csrfToken).toMatch(/^[\w-]{40,}$/)
    expect(String(answer.headers['set-cookie'])).toMatch(/nq_session=.*HttpOnly.*SameSite=Lax/i)
    expect(answer.headers['cache-control']).toBe('no-store')
  })

  it('turns away a change without the token', async () => {
    const person = api.browser()
    await person.get('/session')
    person.forgetToken()
    const answer = await person.post('/auth/sign-in', { email: 'a@b.org', password: 'x' })
    expect(answer).toMatchObject({ status: 403, body: { error: { code: 'csrf_failed' } } })
  })

  it('answers unknown routes and bodies that are not JSON in the contract’s words', async () => {
    const person = api.browser()
    expect((await person.get('/nothing-here')).body).toEqual({ error: { code: 'not_found' } })
    await person.get('/session')
    const notJson = await person.call('POST', '/auth/sign-in', 'email=a', { 'content-type': 'text/plain' })
    expect(notJson.status).toBe(415)
    expect(notJson.body.error.code).toBe('unsupported_media_type')
  })
})

describe('joining', () => {
  it('joins, confirms the address by the emailed link, then signs in', async () => {
    const person = api.browser()
    await person.get('/session')
    expect(await person.post('/auth/sign-up', joiner)).toMatchObject({ status: 202, body: { status: 'check_email' } })

    const early = await person.post('/auth/sign-in', { email: joiner.email, password: joiner.password })
    expect(early.body.error.code).toBe('email_not_verified')

    const { email, token } = await lastEmailTo(api.db, joiner.email)
    expect(email!.subject).toBe('Confirm your email address')
    expect(await person.post('/auth/verify-email', { token })).toMatchObject({ status: 200, body: { status: 'verified' } })
    // A link works once.
    expect((await person.post('/auth/verify-email', { token })).body.error.code).toBe('link_expired')

    const signedIn = await person.post('/auth/sign-in', { email: ' Sample@Example.org ', password: joiner.password })
    expect(signedIn.body).toMatchObject({ status: 'signed_in', user: { name: 'Sample Person', roles: ['member'] } })
    const session = await person.get('/session')
    expect(session.body.user.email).toBe('sample@example.org')
    expect(session.body.expiresAt).toBeTruthy()

    const [row] = await api.db.select().from(accounts).where(eq(accounts.email, joiner.email))
    expect(row!.passwordHash).toMatch(/^\$argon2id\$/)
    expect(row!.privacyAcceptedAt).toBeTruthy()
  })

  it('gives the same answer for an address that already has an account, and tells its owner', async () => {
    await addAccount(api.db, { email: joiner.email })
    const person = api.browser()
    await person.get('/session')
    expect(await person.post('/auth/sign-up', joiner)).toMatchObject({ status: 202, body: { status: 'check_email' } })
    const { email } = await lastEmailTo(api.db, joiner.email)
    expect(email!.subject).toBe('Someone tried to join with your email address')
  })

  it('checks every field the same way the website does, and turns away extra ones', async () => {
    const person = api.browser()
    await person.get('/session')
    const answer = await person.post('/auth/sign-up', { name: ' ', email: 'nope', password: 'short', acceptPrivacyNotice: false })
    expect(answer.status).toBe(422)
    expect(answer.body.error.fields).toEqual({ name: 'missing', email: 'invalid', password: 'too_short', acceptPrivacyNotice: 'missing' })
    const common = await person.post('/auth/sign-up', { ...joiner, password: 'password1234' })
    expect(common.body.error.fields).toEqual({ password: 'too_common' })
    const sneaky = await person.post('/auth/sign-up', { ...joiner, roles: ['administrator'] })
    expect(sneaky.body.error.fields).toEqual({ roles: 'unexpected' })
  })

  it('sends at most 3 emails an hour to one address, without saying so', async () => {
    const person = api.browser()
    await person.get('/session')
    await person.post('/auth/sign-up', joiner)
    for (let i = 0; i < 4; i += 1) {
      expect((await person.post('/auth/verify-email/resend', { email: joiner.email })).status).toBe(202)
    }
    expect(await emailsTo(api.db, joiner.email)).toHaveLength(3)
  })
})

describe('signing in', () => {
  it('gives one answer for a wrong password and an unknown address, then waits after 5', async () => {
    const { email } = await addAccount(api.db, { email: 'member@example.org' })
    const person = api.browser()
    await person.get('/session')
    const unknown = await person.post('/auth/sign-in', { email: 'nobody@example.org', password: 'whatever it is' })
    expect(unknown).toMatchObject({ status: 401, body: { error: { code: 'invalid_credentials' } } })
    for (let i = 0; i < 5; i += 1) {
      expect((await person.post('/auth/sign-in', { email, password: 'wrong password!' })).status).toBe(401)
    }
    const blocked = await person.post('/auth/sign-in', { email, password: 'a long sample password' })
    expect(blocked.status).toBe(429)
    expect(blocked.body.error.retryAfterSeconds).toBeGreaterThan(0)
    expect(blocked.headers['retry-after']).toBe(String(blocked.body.error.retryAfterSeconds))
    api.clock.forward(15 * 60_000)
    expect((await person.post('/auth/sign-in', { email, password: 'a long sample password' })).status).toBe(200)
  })

  it('starts a new session on sign-in, and ends it when the time is up', async () => {
    const { email, password } = await addAccount(api.db, { email: 'member@example.org' })
    const person = api.browser()
    await person.get('/session')
    const visitorCookie = person.jar.get('nq_session')
    await person.post('/auth/sign-in', { email, password })
    expect(person.jar.get('nq_session')).not.toBe(visitorCookie)

    api.clock.forward(limits.memberIdle + 1000)
    const later = await person.get('/session')
    expect(later.body).toMatchObject({ user: null, expired: true })
  })

  it('never lets a staff member without a password in', async () => {
    await api.db.insert(accounts).values({ id: 'acc_new', name: 'New', email: 'new@example.org', emailVerifiedAt: new Date(), roles: ['member', 'administrator'], createdAt: new Date() })
    const { answer } = await signIn(api, 'new@example.org', 'anything at all here')
    expect(answer.body.error.code).toBe('invalid_credentials')
  })
})

describe('two-step sign-in for staff', () => {
  it('sets up the app on first sign-in, then asks for a code that works once', async () => {
    const staff = await addAccount(api.db, { email: 'admin@example.org', roles: ['member', 'administrator'] })
    const first = await signIn(api, staff.email, staff.password)
    expect(first.answer.body.status).toBe('mfa_setup_required')
    const { secret, otpauthUri } = first.answer.body.setup
    expect(otpauthUri).toContain('otpauth://totp/')
    // Nobody is signed in during the code step.
    expect((await first.person.get('/session')).body.user).toBeNull()

    expect((await first.person.post('/auth/mfa/setup/confirm', { code: '000000' })).body.error.code).toBe('invalid_code')
    const confirmed = await first.person.post('/auth/mfa/setup/confirm', { code: appCode(secret, api.clock.now()) })
    expect(confirmed.body.status).toBe('signed_in')
    expect(confirmed.body.recoveryCodes).toHaveLength(8)
    expect(await storedSecret(api.db, api.config.encryptionKey, staff.id)).toBe(secret)

    // Same 30 seconds, same code: refused, because it was used.
    const second = await signIn(api, staff.email, staff.password)
    expect(second.answer.body.status).toBe('mfa_required')
    const reused = await second.person.post('/auth/mfa/verify', { code: appCode(secret, api.clock.now()) })
    expect(reused.body.error.code).toBe('invalid_code')

    api.clock.forward(30_000)
    const fresh = await second.person.post('/auth/mfa/verify', { code: appCode(secret, api.clock.now()) })
    expect(fresh.body).toMatchObject({ status: 'signed_in', user: { roles: ['member', 'administrator'] } })

    // A recovery code works once.
    const [code] = confirmed.body.recoveryCodes
    const third = await signIn(api, staff.email, staff.password)
    expect((await third.person.post('/auth/mfa/verify', { recoveryCode: code })).body.status).toBe('signed_in')
    const fourth = await signIn(api, staff.email, staff.password)
    expect((await fourth.person.post('/auth/mfa/verify', { recoveryCode: code })).body.error.code).toBe('invalid_code')
  })

  it('ends the code step after 5 wrong codes or 5 minutes', async () => {
    const staff = await addAccount(api.db, { email: 'admin@example.org', roles: ['member', 'administrator'] })
    const { person } = await signIn(api, staff.email, staff.password)
    for (let i = 0; i < 4; i += 1) {
      expect((await person.post('/auth/mfa/setup/confirm', { code: '000000' })).body.error.code).toBe('invalid_code')
    }
    expect((await person.post('/auth/mfa/setup/confirm', { code: '000000' })).body.error.code).toBe('mfa_expired')

    const again = await signIn(api, staff.email, staff.password)
    api.clock.forward(limits.codeStep + 1000)
    const late = await again.person.post('/auth/mfa/setup/confirm', { code: appCode(again.answer.body.setup.secret, api.clock.now()) })
    expect(late.status).toBe(403)
  })
})

describe('passwords', () => {
  it('resets a forgotten password and signs out everywhere', async () => {
    const { email, password } = await addAccount(api.db, { email: 'member@example.org' })
    const { person: other } = await signIn(api, email, password)

    const person = api.browser()
    await person.get('/session')
    expect((await person.post('/auth/password/forgot', { email: 'nobody@example.org' })).status).toBe(202)
    expect((await person.post('/auth/password/forgot', { email })).status).toBe(202)
    const { token } = await lastEmailTo(api.db, email)
    const weak = await person.post('/auth/password/reset', { token, password: 'short' })
    expect(weak.body.error.fields).toEqual({ password: 'too_short' })
    expect((await person.post('/auth/password/reset', { token, password: 'a brand new password' })).body.status).toBe('password_changed')
    expect((await lastEmailTo(api.db, email)).email!.subject).toBe('Your password has changed')

    expect((await other.get('/session')).body.user).toBeNull()
    expect((await signIn(api, email, password)).answer.status).toBe(401)
    expect((await signIn(api, email, 'a brand new password')).answer.body.status).toBe('signed_in')
  })

  it('refuses a reset link after an hour', async () => {
    const { email } = await addAccount(api.db, { email: 'member@example.org' })
    const person = api.browser()
    await person.get('/session')
    await person.post('/auth/password/forgot', { email })
    const { token } = await lastEmailTo(api.db, email)
    api.clock.forward(60 * 60_000)
    expect((await person.post('/auth/password/reset', { token, password: 'a brand new password' })).body.error.code).toBe('link_expired')
  })

  it('changes the password, keeps this browser signed in and ends the others', async () => {
    const { email, password } = await addAccount(api.db, { email: 'member@example.org' })
    const { person } = await signIn(api, email, password)
    const { person: other } = await signIn(api, email, password)
    const wrong = await person.post('/account/password', { currentPassword: 'not it at all', newPassword: 'a brand new password' })
    expect(wrong.body.error.fields).toEqual({ currentPassword: 'incorrect' })
    expect((await person.post('/account/password', { currentPassword: password, newPassword: 'a brand new password' })).body.status).toBe('password_changed')
    expect((await person.get('/session')).body.user.email).toBe(email)
    // The new token works for the next change.
    expect((await person.patch('/account', { name: 'New Name' })).body.user.name).toBe('New Name')
    expect((await other.get('/session')).body.user).toBeNull()
  })
})

describe('the account', () => {
  it('needs someone signed in', async () => {
    const person = api.browser()
    await person.get('/session')
    expect((await person.patch('/account', { name: 'X' })).body.error.code).toBe('not_signed_in')
  })

  it('closes the account, deleting the person and every session', async () => {
    const { id, email, password } = await addAccount(api.db, { email: 'member@example.org' })
    const { person } = await signIn(api, email, password)
    expect((await person.post('/account/close', { password: 'not it at all' })).body.error.fields).toEqual({ password: 'incorrect' })
    expect((await person.post('/account/close', { password })).body.status).toBe('closed')
    expect(await api.db.select().from(accounts).where(eq(accounts.id, id))).toHaveLength(0)
    expect(await api.db.select().from(sessions).where(eq(sessions.accountId, id))).toHaveLength(0)
    expect((await signIn(api, email, password)).answer.body.error.code).toBe('invalid_credentials')
  })

  it('signs out everywhere', async () => {
    const { email, password } = await addAccount(api.db, { email: 'member@example.org' })
    const { person } = await signIn(api, email, password)
    const { person: other } = await signIn(api, email, password)
    expect((await person.post('/auth/sign-out-everywhere')).status).toBe(204)
    expect((await other.get('/session')).body.user).toBeNull()
  })
})

describe('the audit log', () => {
  it('records sign-ins and can’t be changed or deleted', async () => {
    const { email, password } = await addAccount(api.db, { email: 'member@example.org' })
    await signIn(api, email, password)
    const rows = await api.db.select().from(auditLog)
    expect(rows.map(row => row.action)).toContain('account.signed_in')
    expect(JSON.stringify(rows)).not.toContain(password)
    await expect(api.db.execute(sql`update audit_log set action = 'changed'`)).rejects.toThrow()
    await expect(api.db.execute(sql`delete from audit_log`)).rejects.toThrow()
  })
})

describe('typing your own password while signed in', () => {
  it('waits after 5 wrong ones', async () => {
    const { email, password } = await addAccount(api.db, { email: 'member@example.org' })
    const { person } = await signIn(api, email, password)
    for (let i = 0; i < 5; i += 1) {
      expect((await person.post('/account/close', { password: 'not it at all' })).status).toBe(422)
    }
    expect((await person.post('/account/close', { password })).status).toBe(429)
    api.clock.forward(15 * 60_000)
    expect((await person.post('/account/close', { password })).body.status).toBe('closed')
  })
})
