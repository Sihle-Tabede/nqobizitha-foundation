/*
 * The API on Netlify (docs/deploy-netlify.md). Netlify starts it when a request comes and may
 * stop it right after, so nothing here waits in the background: emails go out straight after
 * the request that caused them, and an hourly job tries the failed ones again and tidies up.
 */
import type { buildApp } from './app.js'
import { API_PREFIX } from './app.js'
import { readConfig } from './config.js'

type App = Awaited<ReturnType<typeof buildApp>>
/** The part of Netlify's context used here. */
export type NetlifyContext = { ip: string; waitUntil: (work: Promise<unknown>) => void }

/** Always the live settings: whoever sets the site up can't leave a development one on. */
export const netlifyConfig = (env: NodeJS.ProcessEnv = process.env) =>
  readConfig({
    ...env,
    NODE_ENV: 'production',
    EMAIL_TRANSPORT: 'resend',
    // Netlify tells the API each visitor's address itself.
    TRUST_PROXY: '0',
    // The site's main address, which Netlify knows, unless SITE_URL says otherwise. Netlify gives
    // it as http:// until a new domain has its certificate.
    SITE_URL: env.SITE_URL || env.URL?.replace(/^http:/, 'https:'),
  })

/** What the pages read. Netlify keeps it for an hour, or until staff change something. */
export const CONTENT_TAG = 'website-content'
const CONTENT = `${API_PREFIX}/content`

const problem = (status: number, code: string) =>
  Response.json({ error: { code } }, { status, headers: { 'Cache-Control': 'no-store' } })

export function netlifyHandler({
  start,
  sendEmails,
  forgetContent,
  report = console.error,
}: {
  /** Makes the API. Called again after a failure, so a short outage passes by itself. */
  start: () => Promise<App>
  sendEmails: () => Promise<unknown>
  forgetContent: () => Promise<unknown>
  report?: (...what: unknown[]) => void
}) {
  let starting: Promise<App> | undefined
  return async (request: Request, context: NetlifyContext): Promise<Response> => {
    let app: App
    try {
      app = await (starting ??= start())
    } catch (error) {
      starting = undefined
      report("The API can't start:", (error as Error).message)
      return problem(503, 'unavailable')
    }
    // Netlify may have paused this copy for a while. This lets the database pool first drop
    // the connections that ran out meanwhile.
    await new Promise(done => setTimeout(done, 1))

    const { pathname, search } = new URL(request.url)
    const reads = request.method === 'GET' || request.method === 'HEAD'
    const answer = await app.inject({
      method: request.method as 'GET',
      url: pathname + search,
      headers: Object.fromEntries(request.headers),
      remoteAddress: context.ip,
      ...(reads ? {} : { payload: Buffer.from(await request.arrayBuffer()) }),
    })

    const headers = new Headers({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' })
    for (const [name, value] of Object.entries(answer.headers)) {
      if (['connection', 'content-length', 'date', 'keep-alive', 'transfer-encoding'].includes(name)) continue
      if (Array.isArray(value)) for (const one of value) headers.append(name, one)
      else if (value !== undefined) headers.set(name, String(value))
    }
    if (pathname === CONTENT && answer.statusCode === 200) {
      headers.set('Netlify-CDN-Cache-Control', 'public, durable, s-maxage=3600')
      headers.set('Netlify-Cache-Tag', CONTENT_TAG)
    }

    if (!reads) {
      if (answer.statusCode < 300 && pathname.startsWith(`${API_PREFIX}/admin/content`)) {
        // Before answering, so staff see their change. If it fails, it shows within the hour.
        await forgetContent().catch(error => report('Clearing the saved content failed:', error))
      }
      context.waitUntil(sendEmails().catch(error => report('Sending emails failed:', error)))
    }
    const empty = request.method === 'HEAD' || answer.statusCode === 204 || answer.statusCode === 304
    return new Response(empty ? null : new Uint8Array(answer.rawPayload), { status: answer.statusCode, headers })
  }
}
