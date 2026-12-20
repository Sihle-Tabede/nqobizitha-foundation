import { afterEach, beforeEach, expect, it } from 'vitest'
import { buildApp } from '../src/app.js'
import { cleanUp } from '../src/cleanup.js'
import { readConfig } from '../src/config.js'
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

it('answers only the website’s Worker, and limits each visitor by the address it passes on', async () => {
  const PROXY_SECRET = 'a'.repeat(40)
  const app = await buildApp({ db: api.db, config: { ...api.config, PROXY_SECRET } })
  app.get('/ip', async request => request.ip)
  const ask = (url: string, headers: Record<string, string> = {}) => app.inject({ url, headers })
  const from = (address: string) => ({ 'x-proxy-secret': PROXY_SECRET, 'x-visitor-address': address })

  expect((await ask('/api/v1/health')).statusCode).toBe(200)
  expect((await ask('/api/v1/session')).statusCode).toBe(403)
  expect((await ask('/api/v1/content', { 'x-proxy-secret': 'b'.repeat(40) })).statusCode).toBe(403)
  expect((await ask('/ip', from('203.0.113.7'))).body).toBe('203.0.113.7')
  expect((await ask('/ip', from('2001:db8::1'))).body).toBe('2001:db8::1')
  expect((await ask('/ip', from('made up'))).body).toBe('127.0.0.1')

  for (let i = 0; i < 300; i += 1) await ask('/api/v1/session', from('203.0.113.9'))
  expect((await ask('/api/v1/session', from('203.0.113.9'))).statusCode).toBe(429)
  expect((await ask('/api/v1/session', from('203.0.113.10'))).statusCode).toBe(200)
  await app.close()
})

it('won’t start in production without knowing how visitors reach it', () => {
  const production = {
    NODE_ENV: 'production',
    DATABASE_URL: 'postgres://db.example.org/app',
    SITE_URL: 'https://site.example.org',
    DATA_ENCRYPTION_KEY: Buffer.alloc(32).toString('base64'),
    EMAIL_TRANSPORT: 'resend',
    EMAIL_FROM: 'no-reply@example.org',
    RESEND_API_KEY: 're_test',
  }
  expect(() => readConfig(production)).toThrow('PROXY_SECRET')
  expect(() => readConfig({ ...production, PROXY_SECRET: 'too short' })).toThrow('at least 32')
  expect(readConfig({ ...production, PROXY_SECRET: 'a'.repeat(40) }).production).toBe(true)
  expect(readConfig({ ...production, TRUST_PROXY: '3' }).production).toBe(true)
})
