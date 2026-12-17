import { eq } from 'drizzle-orm'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { emailOutbox, nominations } from '../src/db/schema.js'
import { sendWaiting } from '../src/email.js'
import { addAccount, appCode, openNominations, signIn, START, startApi } from './helpers.js'

let api: Awaited<ReturnType<typeof startApi>>
beforeEach(async () => {
  api = await startApi()
})
afterEach(async () => {
  await api.close()
})

const DAY = 24 * 60 * 60_000
// Category 1 has five rules.
const nomination = {
  categoryNumber: 1,
  nominating: 'other',
  nomineeName: 'Sample Nominee',
  nomineeCommunity: 'Ncotshane',
  nomineeRole: 'Maskandi musician',
  reason: 'They teach young people to play guitar every Saturday at the hall.',
  requirementsConfirmed: [0, 1, 2, 3, 4],
  agreesToReview: true,
}
const key = (n = 1) => ({ 'idempotency-key': `test-key-${n}-0000` })

async function member(email = 'member@example.org') {
  const account = await addAccount(api.db, { email })
  const { person } = await signIn(api, account.email, account.password)
  return { ...account, person }
}

/** A staff member signed in through the code step. */
async function staff(email: string, roles: string[]) {
  const account = await addAccount(api.db, { email, roles: ['member', ...roles] })
  const { person, answer } = await signIn(api, account.email, account.password)
  await person.post('/auth/mfa/setup/confirm', { code: appCode(answer.body.setup.secret, api.clock.now()) })
  return { ...account, person }
}

describe('nominations', () => {
  it('says when nominations are open', async () => {
    const visitor = api.browser()
    expect((await visitor.get('/nominations/window')).body).toEqual({ opensAt: null, closesAt: null, open: false })
    await openNominations(api.db, START, new Date(START.getTime() + DAY))
    expect((await visitor.get('/nominations/window')).body.open).toBe(true)
  })

  it('turns nominations away while they are closed', async () => {
    const { person } = await member()
    const answer = await person.post('/nominations', nomination, key())
    expect(answer).toMatchObject({ status: 409, body: { error: { code: 'nominations_closed' } } })
  })

  it('needs someone signed in', async () => {
    await openNominations(api.db, START, new Date(START.getTime() + DAY))
    const visitor = api.browser()
    await visitor.get('/session')
    expect((await visitor.post('/nominations', nomination, key())).body.error.code).toBe('not_signed_in')
  })

  it('takes a nomination once, however often it is sent, and emails a reference', async () => {
    await openNominations(api.db, START, new Date(START.getTime() + DAY))
    const { person, email } = await member()
    const first = await person.post('/nominations', nomination, key())
    expect(first.status).toBe(201)
    expect(first.body.nomination).toMatchObject({ status: 'received' })
    expect(first.body.nomination.reference).toMatch(/^NOM-[A-Z2-9]{4}-[A-Z2-9]{4}$/)
    const again = await person.post('/nominations', nomination, key())
    expect(again.body.nomination.id).toBe(first.body.nomination.id)
    expect(await api.db.select().from(nominations)).toHaveLength(1)

    const [sent] = await api.db.select().from(emailOutbox).where(eq(emailOutbox.to, email))
    expect(sent!.subject).toContain(first.body.nomination.reference)

    const mine = await person.get('/nominations/mine')
    expect(mine.body.nominations).toEqual([
      expect.objectContaining({ reference: first.body.nomination.reference, categoryTitle: 'Best Maskandi Artist', status: 'received' }),
    ])
  })

  it('checks the form the way the website does', async () => {
    await openNominations(api.db, START, new Date(START.getTime() + DAY))
    const { person } = await member()
    expect((await person.post('/nominations', nomination)).body.error.code).toBe('bad_request')
    const answer = await person.post(
      '/nominations',
      { ...nomination, categoryNumber: 14, nomineeName: 'Al', reason: 'Too short', agreesToReview: false },
      key(),
    )
    expect(answer.body.error.fields).toEqual({ categoryNumber: 'invalid', nomineeName: 'too_short', reason: 'too_short', agreesToReview: 'missing' })
    const unticked = await person.post('/nominations', { ...nomination, requirementsConfirmed: [0, 1] }, key(2))
    expect(unticked.body.error.fields).toEqual({ requirementsConfirmed: 'missing' })
  })

  it('lets the member withdraw their own nomination, and nobody else', async () => {
    await openNominations(api.db, START, new Date(START.getTime() + DAY))
    const { person } = await member()
    const { nomination: sent } = (await person.post('/nominations', nomination, key())).body
    const { person: stranger } = await member('other@example.org')
    expect((await stranger.post(`/nominations/${sent.id}/withdraw`)).status).toBe(404)
    expect((await person.post(`/nominations/${sent.id}/withdraw`)).body.nomination.status).toBe('withdrawn')
    expect((await person.post(`/nominations/${sent.id}/withdraw`)).body.error.code).toBe('conflict')
  })

  it('keeps nominations when their sender closes their account', async () => {
    await openNominations(api.db, START, new Date(START.getTime() + DAY))
    const { person, password } = await member()
    await person.post('/nominations', nomination, key())
    await person.post('/account/close', { password })
    const [row] = await api.db.select().from(nominations)
    expect(row!.accountId).toBeNull()
  })
})

describe('staff', () => {
  it('lets an awards officer decide, but not on their own nomination', async () => {
    await openNominations(api.db, START, new Date(START.getTime() + DAY))
    const { person } = await member()
    const { nomination: sent } = (await person.post('/nominations', nomination, key())).body
    const officer = await staff('awards@example.org', ['awards_officer'])
    const { nomination: own } = (await officer.person.post('/nominations', nomination, key(9))).body

    expect((await person.get('/admin/nominations')).body.error.code).toBe('forbidden')
    const list = await officer.person.get('/admin/nominations?status=received')
    expect(list.body.nominations).toHaveLength(2)

    expect((await officer.person.post(`/admin/nominations/${own.id}/decision`, { decision: 'accept' })).body.error.code).toBe('forbidden')
    const missingReason = await officer.person.post(`/admin/nominations/${sent.id}/decision`, { decision: 'decline' })
    expect(missingReason.body.error.fields).toEqual({ reason: 'missing' })
    const declined = await officer.person.post(`/admin/nominations/${sent.id}/decision`, { decision: 'decline', reason: 'Lives outside the area.' })
    expect(declined.body.nomination.status).toBe('not_accepted')
    expect((await person.get('/nominations/mine')).body.nominations[0]).toMatchObject({ status: 'not_accepted', reason: 'Lives outside the area.' })
  })

  it('shows the audit log to auditors only', async () => {
    const officer = await staff('awards@example.org', ['awards_officer'])
    const auditor = await staff('audit@example.org', ['auditor'])
    expect((await officer.person.get('/admin/audit-log')).body.error.code).toBe('forbidden')
    const log = await auditor.person.get('/admin/audit-log?action=account.two_step_set_up')
    expect(log.body.entries.map((entry: { target: string }) => entry.target)).toEqual([auditor.id, officer.id])
  })
})

describe('the email outbox', () => {
  it('sends what is waiting and tries a failed email again later', async () => {
    await addAccount(api.db, { email: 'member@example.org' })
    const person = api.browser()
    await person.get('/session')
    await person.post('/auth/password/forgot', { email: 'member@example.org' })

    const sent: string[] = []
    let failing = true
    const send = async (email: { to: string; text: string }) => {
      if (failing) throw new Error('Email service down')
      sent.push(email.text)
    }
    expect(await sendWaiting(api.db, api.config, send, api.clock.now())).toBe(0)
    failing = false
    // Not yet: it waits a minute after the first failure.
    expect(await sendWaiting(api.db, api.config, send, api.clock.now())).toBe(0)
    expect(await sendWaiting(api.db, api.config, send, new Date(api.clock.now().getTime() + 60_000))).toBe(1)
    expect(sent[0]).toContain(`${api.config.SITE_URL}/reset-password?token=`)
  })
})
