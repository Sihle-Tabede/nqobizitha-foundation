/*
 * Runs on Cloudflare, for /api/* only (wrangler.jsonc): passes the website's API requests on to
 * the API on Railway, so both share one address and the sign-in cookie belongs to the website.
 * Every other address is a file or a page, which Cloudflare serves without this code.
 *
 * Two secrets, set in Cloudflare (docs/deploy-cloudflare-railway.md):
 *   API_ORIGIN    the API's own address, https://<name>.up.railway.app
 *   PROXY_SECRET  the same long random text the API has. It proves a request came through here,
 *                 which is why the API believes the visitor's address it is told.
 */
const problem = (status, code) =>
  Response.json({ error: { code } }, { status, headers: { 'Cache-Control': 'no-store' } })

async function passOn(request, env) {
  const { pathname, search } = new URL(request.url)
  if (!pathname.startsWith('/api/v1/')) return problem(404, 'not_found')

  if (!env.API_ORIGIN || !env.PROXY_SECRET) {
    console.error('Set API_ORIGIN and PROXY_SECRET under Settings > Variables and Secrets.')
    return problem(503, 'unavailable')
  }
  try {
    const target = new URL(pathname + search, env.API_ORIGIN)
    // Plain http would show the secret and people's passwords to anyone on the way.
    if (target.protocol !== 'https:' && target.hostname !== '127.0.0.1')
      throw new Error('API_ORIGIN must start with https://')
    const onward = new Request(target, request)
    // Set, never added to: whatever a visitor sent under these names is replaced.
    onward.headers.set('X-Proxy-Secret', env.PROXY_SECRET)
    onward.headers.set('X-Visitor-Address', request.headers.get('CF-Connecting-IP') ?? '')
    return await fetch(onward, { redirect: 'manual' })
  } catch (error) {
    console.error(`The API can't be reached: ${error.message}`)
    return problem(503, 'unavailable')
  }
}

export default {
  async fetch(request, env) {
    const answer = await passOn(request, env)
    const response = new Response(answer.body, answer)
    // public/_headers covers files and pages only, not what this code answers.
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
    response.headers.set('X-Content-Type-Options', 'nosniff')
    response.headers.set('X-Frame-Options', 'DENY')
    return response
  },
}
