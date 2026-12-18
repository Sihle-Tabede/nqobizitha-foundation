/*
 * Talks to the foundation's API (docs/api-contract.md), which lives at API_BASE
 * (src/lib/accountsOpen.js). Only the account pages use it, so builds with accounts closed
 * leave it out.
 *
 * Sign-in lives in a cookie the browser keeps and scripts can't read. This file never
 * stores anything: the token that guards against other websites posting here
 * (X-CSRF-Token) is kept in memory only.
 */
import { API_BASE } from './accountsOpen'

const TIMEOUT_MS = 15000
// The first question of a visit. On a free plan the API sleeps when nobody uses it and takes
// about a minute to wake (docs/deploy-render.md).
const FIRST_TIMEOUT_MS = 75000
let csrfToken = ''
const endedListeners = new Set()

export class ApiError extends Error {
  /**
   * @param {number} status HTTP status, or 0 when the API couldn't be reached.
   * @param {string} code One of the error codes in docs/api-contract.md.
   * @param {object} [details] `fields` for form problems, `retryAfterSeconds` when told to wait.
   */
  constructor(status, code, details = {}) {
    super(code)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = details.fields ?? {}
    this.retryAfterSeconds = details.retryAfterSeconds
  }
}

/** Calls `listener(code)` whenever the API says the person is no longer signed in. */
export function onSignedOutByServer(listener) {
  endedListeners.add(listener)
  return () => endedListeners.delete(listener)
}

async function send(path, { method = 'GET', body, headers: extraHeaders } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(
    () => controller.abort(),
    path === '/session' ? FIRST_TIMEOUT_MS : TIMEOUT_MS,
  )
  const headers = { Accept: 'application/json', ...extraHeaders }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (method !== 'GET' && csrfToken) headers['X-CSRF-Token'] = csrfToken
  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'include',
      cache: 'no-store',
      signal: controller.signal,
    })
  } catch {
    throw new ApiError(0, controller.signal.aborted ? 'timeout' : 'network')
  } finally {
    clearTimeout(timer)
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null)
  if (typeof data?.csrfToken === 'string') csrfToken = data.csrfToken
  if (!response.ok) {
    const error = data?.error ?? {}
    const code = typeof error.code === 'string' ? error.code : 'unexpected'
    throw new ApiError(response.status, code, error)
  }
  return data
}

/**
 * Sends a request and returns the JSON answer, or throws an ApiError. `options` takes
 * `method`, `body` and `headers` (such as Idempotency-Key). If the guard token
 * has gone stale it fetches a fresh one and tries once more.
 */
export async function api(path, options = {}) {
  try {
    try {
      return await send(path, options)
    } catch (error) {
      if (error.code !== 'csrf_failed' || path === '/session') throw error
      await send('/session')
      return await send(path, options)
    }
  } catch (error) {
    if (error.code === 'session_expired' || error.code === 'not_signed_in') {
      endedListeners.forEach(listener => listener(error.code))
    }
    throw error
  }
}
