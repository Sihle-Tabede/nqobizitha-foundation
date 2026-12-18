import { afterEach, beforeEach, expect, it } from 'vitest'
import { buildApp } from '../src/app.js'
import { cleanUp } from '../src/cleanup.js'
import { accounts, emailOutbox, sessions } from '../src/db/schema.js'
import { addAccount, signIn, startApi } from './helpers.js'

let api: Awaited<ReturnType<typeof startApi>>
beforeEach(async () => {
  api = await startApi()
})
afterEach(() => api.close())

const HOUR = 3600_000

it('answers the host’s health check without starting a session or counting it', async () => {
  for (let i = 0; i < 305; i += 1) {
    const answer = await api.app.inject('/api/v1/health')
    expect(answer.statusCode).toBe(200)
    expect(answer.cookies).toEqual([])
  }
  expect(await api.db.select().from(sessions)).toEqual([])
})

it('clears out what has run out, and keeps people, live sessions and recent emails', async () => {
  const { email, password } = await addAccount(api.db, { email: 'member@example.org' })
  await api.browser().get('/session')
  const { person } = await signIn(api, email, password)
  const at = api.clock.now()
  await api.db.insert(emailOutbox).values({ to: email, subject: 'Hi', text: 'Hello', createdAt: at, sendAfter: at, sentAt: at })

  api.clock.forward(3 * HOUR)
  await cleanUp(api.db, api.clock.now())
  expect(await api.db.select().from(sessions)).toHaveLength(1)
  expect((await person.get('/session')).body.user.email).toBe(email)
  expect(await api.db.select().from(emailOutbox)).toHaveLength(1)

  api.clock.forward(31 * 24 * HOUR)
  await cleanUp(api.db, api.clock.now())
  expect(await api.db.select().from(sessions)).toHaveLength(0)
  expect(await api.db.select().from(emailOutbox)).toHaveLength(0)
  expect(await api.db.select().from(accounts)).toHaveLength(1)
})

it('sees the visitor’s own address behind the host’s proxies, and not one they made up', async () => {
  const ipBehind = async (proxies: number) => {
    const app = await buildApp({ db: api.db, config: { ...api.config, TRUST_PROXY: proxies } })
    app.get('/ip', async request => request.ip)
    const forwarded = 'made-up, 203.0.113.7, 10.1.1.1, 10.2.2.2'
    const { body } = await app.inject({ url: '/ip', headers: { 'x-forwarded-for': forwarded } })
    await app.close()
    return body
  }
  expect(await ipBehind(3)).toBe('203.0.113.7')
  expect(await ipBehind(0)).toBe('127.0.0.1')
})
