import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildApp } from '../src/app.js'
import { cleanUp } from '../src/cleanup.js'
import { rateLimits } from '../src/db/schema.js'
import { netlifyConfig, netlifyHandler } from '../src/netlify.js'
import { signInStaff, startApi } from './helpers.js'

let api: Awaited<ReturnType<typeof startApi>>
beforeEach(async () => {
  api = await startApi()
})
afterEach(() => api.close())

function netlify(start = async () => api.app) {
  const work: Promise<unknown>[] = []
  const sendEmails = vi.fn(async () => {})
  const forgetContent = vi.fn(async () => {})
  const report = vi.fn()
  const handler = netlifyHandler({ start, sendEmails, forgetContent, report })
  const ask = (path: string, init?: RequestInit, ip = '203.0.113.7') =>
    handler(new Request(`https://site.example.org/api/v1${path}`, init), { ip, waitUntil: job => work.push(job) })
  return { ask, sendEmails, forgetContent, report, work }
}

/** A visitor's cookie and token, ready to send something. */
async function visitor(ask: ReturnType<typeof netlify>['ask']) {
  const session = await ask('/session')
  const { csrfToken } = (await session.json()) as { csrfToken: string }
  const headers = {
    Cookie: session.headers.getSetCookie()[0]!.split(';')[0]!,
    'X-CSRF-Token': csrfToken,
    'Content-Type': 'application/json',
  }
  return (path: string, body: object, ip?: string) => ask(path, { method: 'POST', headers, body: JSON.stringify(body) }, ip)
}

const event = { title: 'A walk', when: 'Saturday', location: 'Pongola', description: 'A made-up event.' }
const signIn = { email: 'nobody@example.org', password: 'a wrong password' }

describe('on Netlify', () => {
  it('passes requests, cookies and answers through, and sends emails after a change', async () => {
    const { ask, sendEmails, work } = netlify()
    const send = await visitor(ask)
    expect(sendEmails).not.toHaveBeenCalled()
    const answer = await send('/auth/sign-in', signIn)
    expect(answer.status).toBe(401)
    expect(await answer.json()).toEqual({ error: { code: 'invalid_credentials' } })
    expect(answer.headers.get('cache-control')).toBe('no-store')
    expect(sendEmails).toHaveBeenCalledTimes(1)
    expect(work).toHaveLength(1)
  })

  it('lets Netlify keep the website’s content, and nothing personal', async () => {
    const { ask } = netlify()
    const content = await ask('/content')
    expect(content.headers.get('netlify-cdn-cache-control')).toContain('s-maxage=3600')
    expect(content.headers.get('set-cookie')).toBeNull()
    expect((await ask('/session')).headers.get('netlify-cdn-cache-control')).toBeNull()
  })

  it('clears the kept content when staff change it, and not when they may not', async () => {
    const { ask, forgetContent } = netlify()
    const staff = await signInStaff(api, 'editor@example.org', ['content_editor'])
    const cookie = [...staff.person.jar].map(([name, value]) => `${name}=${value}`).join('; ')
    const { csrfToken } = (await staff.person.get('/session')).body
    const change = (headers: Record<string, string>) =>
      ask('/admin/content/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ data: event }),
      })
    expect((await change({})).status).toBe(403)
    expect(forgetContent).not.toHaveBeenCalled()
    const answer = await change({ Cookie: cookie, 'X-CSRF-Token': csrfToken })
    if (answer.status < 300) expect(forgetContent).toHaveBeenCalledTimes(1)
    else expect.fail(`${answer.status} ${await answer.text()}`)
  })

  it('counts sign-in tries for each visitor across every copy of the API', async () => {
    const copies = [netlify(), netlify(async () => buildApp({ db: api.db, config: api.config, now: api.clock.now }))]
    const senders = [await visitor(copies[0]!.ask), await visitor(copies[1]!.ask)]
    const tries = async (ip: string, times: number) => {
      let last = 0
      for (let i = 0; i < times; i += 1) last = (await senders[i % 2]!('/auth/sign-in', {}, ip)).status
      return last
    }
    expect(await tries('203.0.113.7', 60)).not.toBe(429)
    expect(await tries('203.0.113.7', 2)).toBe(429)
    expect(await tries('203.0.113.8', 1)).not.toBe(429)
    api.clock.forward(16 * 60_000)
    expect(await tries('203.0.113.7', 1)).not.toBe(429)

    api.clock.forward(16 * 60_000)
    await cleanUp(api.db, api.clock.now())
    expect(await api.db.select().from(rateLimits)).toEqual([])
  })

  it('answers "unavailable" while it can’t start, and recovers by itself', async () => {
    const start = vi.fn(async () => api.app).mockRejectedValueOnce(new Error('no database'))
    const { ask, report } = netlify(start)
    expect((await ask('/health')).status).toBe(503)
    expect(report).toHaveBeenCalled()
    expect((await ask('/health')).status).toBe(200)
  })

  it('always uses live settings, and the site’s own address', () => {
    const env = {
      NODE_ENV: 'development',
      EMAIL_TRANSPORT: 'console',
      URL: 'http://site.example.org',
      DATABASE_URL: 'postgres://db.example.org/app',
      DATA_ENCRYPTION_KEY: Buffer.alloc(32).toString('base64'),
      EMAIL_FROM: 'no-reply@example.org',
      RESEND_API_KEY: 're_test',
    }
    expect(netlifyConfig(env)).toMatchObject({
      production: true,
      cookieSecure: true,
      EMAIL_TRANSPORT: 'resend',
      SITE_URL: 'https://site.example.org',
      contentNeedsTwoPeople: true,
    })
    expect(() => netlifyConfig({ ...env, DATABASE_URL: '' })).toThrow('DATABASE_URL')
  })
})
