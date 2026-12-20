// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import worker from '../../worker/index.js'

const env = { API_ORIGIN: 'https://api.example.org', PROXY_SECRET: 'the-secret' }
const ask = (path, init, settings = env) =>
  worker.fetch(new Request(`https://site.example.org${path}`, init), settings)

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () => new Response('{}', { headers: { 'Set-Cookie': '__Host-session=abc; Path=/' } }),
    ),
  )
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('passes a request on to the API whole, and its answer back', async () => {
  const answer = await ask('/api/v1/sign-in?x=1', {
    method: 'POST',
    body: '{"a":1}',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': 'token',
      Cookie: '__Host-session=old',
    },
  })
  const [sent] = fetch.mock.calls[0]
  expect(sent.url).toBe('https://api.example.org/api/v1/sign-in?x=1')
  expect(sent.method).toBe('POST')
  expect(await sent.text()).toBe('{"a":1}')
  expect(sent.headers.get('X-CSRF-Token')).toBe('token')
  expect(answer.headers.get('Set-Cookie')).toContain('__Host-session=abc')
  expect(answer.headers.get('X-Content-Type-Options')).toBe('nosniff')
})

it('replaces an address or secret the visitor made up', async () => {
  await ask('/api/v1/session', {
    headers: {
      'CF-Connecting-IP': '203.0.113.7',
      'X-Visitor-Address': '1.1.1.1',
      'X-Proxy-Secret': 'guess',
    },
  })
  const [sent] = fetch.mock.calls[0]
  expect(sent.headers.get('X-Visitor-Address')).toBe('203.0.113.7')
  expect(sent.headers.get('X-Proxy-Secret')).toBe('the-secret')
})

it('says the API is unavailable when it is down, not set up, or not https', async () => {
  fetch.mockRejectedValueOnce(new Error('connection refused'))
  expect((await ask('/api/v1/session')).status).toBe(503)
  fetch.mockClear()
  expect((await ask('/api/v1/session', {}, {})).status).toBe(503)
  const plain = await ask('/api/v1/session', {}, { ...env, API_ORIGIN: 'http://api.example.org' })
  expect(plain.status).toBe(503)
  expect(await plain.json()).toEqual({ error: { code: 'unavailable' } })
  expect((await ask('/api/other')).status).toBe(404)
  expect(fetch).not.toHaveBeenCalled()
})
