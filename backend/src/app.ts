/*
 * The API (docs/api-contract.md). buildApp() makes it without listening, so tests can call it
 * directly; src/index.ts starts it for real.
 */
import { isIP } from 'node:net'
import cookie from '@fastify/cookie'
import rateLimit from '@fastify/rate-limit'
import Fastify, { type FastifyError, type FastifyRequest } from 'fastify'
import type { Config } from './config.js'
import type { Db } from './db/index.js'
import { ApiFailure, fail } from './lib/errors.js'
import { sameText } from './lib/security.js'
import { accountRoutes } from './routes/accounts.js'
import { adminRoutes } from './routes/admin.js'
import { contentRoutes, publicContentRoutes } from './routes/content.js'
import { nominationRoutes } from './routes/nominations.js'
import { staffRoutes } from './routes/staff.js'
import { clearSessionCookie, findSession, setSessionCookie, timeLeft, type Found } from './sessions.js'

declare module 'fastify' {
  interface FastifyRequest {
    found: Found
    /** Milliseconds the live session has left (0 without one). */
    sessionTimeLeft: number
  }
}

export type AppContext = {
  db: Db
  config: Config
  /** The time, which tests can move forward. */
  now: () => Date
}

export const API_PREFIX = '/api/v1'
const HEALTH = `${API_PREFIX}/health`

export async function buildApp({
  db,
  config,
  now = () => new Date(),
  logger = false,
  rateLimits = true,
}: Omit<AppContext, 'now'> & {
  now?: () => Date
  logger?: boolean
  /** Limits per IP address. Only the website's own tests switch them off: every request there comes from one address. */
  rateLimits?: boolean
}) {
  const app = Fastify({
    bodyLimit: 16 * 1024,
    // The visitor's address is the one this many proxies back. As a function, because Fastify
    // trusts nobody when given a plain number. Only right where nobody can reach the server
    // without going through those proxies, as on Render.
    trustProxy: config.TRUST_PROXY ? (_address: string, hop: number) => hop < config.TRUST_PROXY : false,
    // Fastify's request logs carry the method and path, never cookies or bodies.
    logger: logger && { level: config.production ? 'info' : 'warn' },
  })
  const context: AppContext = { db, config, now }
  // JSON only: anything else is 415, as the contract says.
  app.removeContentTypeParser('text/plain')

  // Behind the website's Worker, only the Worker may ask, and it says who the visitor is. This
  // has to come before the limits, which count by that address.
  const secret = config.PROXY_SECRET
  if (secret) {
    app.addHook('onRequest', async request => {
      if (request.url === HEALTH) return
      const { 'x-proxy-secret': sent, 'x-visitor-address': address } = request.headers
      if (typeof sent !== 'string' || !sameText(sent, secret)) throw fail(403, 'forbidden')
      if (typeof address === 'string' && isIP(address)) Object.defineProperty(request, 'ip', { value: address })
    })
  }

  await app.register(cookie)
  // Per address, for everything. Routes with their own limits set them below.
  if (rateLimits) await app.register(rateLimit, {
    max: 300,
    timeWindow: 5 * 60_000,
    errorResponseBuilder: (_request, details) =>
      fail(429, 'rate_limited', { retryAfterSeconds: Math.ceil(details.ttl / 1000) }),
  })

  app.decorateRequest('found', null as unknown as Found)
  app.decorateRequest('sessionTimeLeft', 0)

  app.addHook('onSend', async (_request, reply, payload) => {
    // Uploaded photos say for themselves how long to keep them.
    if (!reply.hasHeader('Cache-Control')) reply.header('Cache-Control', 'no-store')
    return payload
  })

  app.setErrorHandler((error: FastifyError | ApiFailure, request, reply) => {
    if (error instanceof ApiFailure) {
      const { status, code, extra } = error
      if (extra.retryAfterSeconds) reply.header('Retry-After', String(extra.retryAfterSeconds))
      if (code === 'session_expired') clearSessionCookie(reply, config)
      return reply.status(status).send({ error: { code, ...extra } })
    }
    const known: Record<string, [number, string]> = {
      FST_ERR_CTP_BODY_TOO_LARGE: [413, 'too_large'],
      FST_ERR_CTP_INVALID_MEDIA_TYPE: [415, 'unsupported_media_type'],
      FST_ERR_CTP_INVALID_JSON_BODY: [400, 'bad_request'],
      FST_ERR_CTP_EMPTY_JSON_BODY: [400, 'bad_request'],
    }
    const match = error.code ? known[error.code] : undefined
    if (match) return reply.status(match[0]).send({ error: { code: match[1] } })
    if (error.statusCode === 400) return reply.status(400).send({ error: { code: 'bad_request' } })
    request.log.error(error)
    return reply.status(500).send({ error: { code: 'server_error' } })
  })

  app.setNotFoundHandler((_request, reply) => reply.status(404).send({ error: { code: 'not_found' } }))

  // For the host: is the server up? No session, no database and no limit.
  app.get(HEALTH, { config: { rateLimit: false }, logLevel: 'warn' }, async () => ({ status: 'ok' }))

  publicContentRoutes(app, context, API_PREFIX)

  await app.register(
    async api => {
      // Who is asking: the session behind the cookie.
      api.addHook('preHandler', async (request, reply) => {
        const cookie = request.cookies[config.cookieName]
        request.found = await findSession(db, cookie, now())
        const { session, account } = request.found
        if (session && cookie) {
          // Activity keeps the session going, so the cookie's lifetime moves with it. A route
          // that starts or ends a session sets the cookie again, replacing this one.
          request.sessionTimeLeft = timeLeft(session, account, now())
          setSessionCookie(reply, config, cookie, request.sessionTimeLeft)
        }
        // Every change needs the token from GET /session, so another website can't post here.
        if (request.method !== 'GET' && request.method !== 'HEAD') {
          const sent = request.headers['x-csrf-token']
          const session = request.found.session
          if (!session || typeof sent !== 'string' || !sameText(sent, session.csrfToken)) {
            if (request.found.expired) throw fail(401, 'session_expired')
            throw fail(403, 'csrf_failed')
          }
        }
      })
      await accountRoutes(api, context)
      await nominationRoutes(api, context)
      await adminRoutes(api, context)
      await contentRoutes(api, context)
      await staffRoutes(api, context)
    },
    { prefix: API_PREFIX },
  )

  return app
}

/** The signed-in account, or a 401. */
export function signedIn(request: FastifyRequest) {
  const { account, expired } = request.found
  if (!account) throw fail(401, expired ? 'session_expired' : 'not_signed_in')
  return account
}

/** The signed-in account if it holds one of the roles, or a 401/403. */
export function withRole(request: FastifyRequest, roles: readonly string[]) {
  const account = signedIn(request)
  if (!account.roles.some(role => roles.includes(role))) throw fail(403, 'forbidden')
  return account
}
