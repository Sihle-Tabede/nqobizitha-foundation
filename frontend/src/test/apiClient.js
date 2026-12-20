/*
 * Lets the website's tests talk to the real API that apiServer.js starts: a fetch() that
 * sends /api/v1 requests there and keeps the cookies the API sets, the way a browser would,
 * and helpers for the test-only /__test routes.
 */
import { inject } from 'vitest'

export const API = '/api/v1'
let server = 'apiOrigin'
/** Which of the APIs in apiServer.js this test file uses. */
export const useServer = name => {
  server = name
}
const origin = () => inject(server)
// The real fetch, kept before the tests put apiFetch() in its place.
const realFetch = globalThis.fetch

export function apiFetch() {
  const jar = new Map()
  return async function fetch(url, init = {}) {
    const { pathname, search } = new URL(url, 'http://localhost')
    // jsdom's AbortSignal isn't one Node's fetch accepts; the website's own timeout isn't tested here.
    const rest = { ...init }
    delete rest.signal
    const headers = { ...rest.headers }
    if (jar.size) headers.cookie = [...jar].map(([name, value]) => `${name}=${value}`).join('; ')
    const response = await realFetch(`${origin()}${pathname}${search}`, { ...rest, headers })
    for (const cookie of response.headers.getSetCookie()) {
      const [name, value] = cookie.split(';')[0].split('=')
      if (/max-age=0(;|$)/i.test(cookie) || !value) jar.delete(name)
      else jar.set(name, value)
    }
    return response
  }
}

async function testRoute(method, path, body) {
  const response = await realFetch(`${origin()}/__test${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  })
  return response.json()
}

export const api = {
  /** Empties the database. */
  reset: () => testRoute('POST', '/reset'),
  /** Adds a confirmed account. Staff `withApp` already have an authenticator app. */
  addAccount: person => testRoute('POST', '/accounts', person),
  accountEmails: async () => (await testRoute('GET', '/accounts')).emails,
  /** The code the person's authenticator app shows now. */
  codeFor: async email => (await testRoute('POST', '/code', { email })).code,
  emails: async () => (await testRoute('GET', '/emails')).emails,
  /** The path in the newest email to this address, such as /verify-email?token=… */
  latestLink: async to => (await api.emails()).filter(email => email.to === to).at(-1)?.linkUrl,
  openNominations: open => testRoute('POST', '/nominations', { open }),
  endSessions: () => testRoute('POST', '/end-sessions'),
}
