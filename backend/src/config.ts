/*
 * Settings, read from the environment (and from backend/.env when it exists).
 * Secrets live only here, never in the website's VITE_* settings.
 */
import { z } from 'zod'

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    HOST: z.string().default('127.0.0.1'),
    PORT: z.coerce.number().int().positive().default(8787),
    // The public website, for links in emails: https://<site> (no trailing slash).
    SITE_URL: z.url().default('http://localhost:5173'),
    // A real PostgreSQL database: postgres://user:password@host:5432/name. Without it the
    // server uses PGlite, a Postgres that runs inside Node, keeping its files in PGLITE_DIR
    // (or only in memory when PGLITE_DIR is "memory"). Production must set DATABASE_URL.
    DATABASE_URL: z.string().optional(),
    PGLITE_DIR: z.string().default('.data/pglite'),
    // 32 random bytes, base64. Encrypts authenticator secrets in the database.
    // `npm run setup` makes one in backend/.env.
    DATA_ENCRYPTION_KEY: z
      .string()
      .refine(value => Buffer.from(value, 'base64').length === 32, 'must be 32 bytes, base64'),
    // Sends emails: "console" prints them (development), "resend" uses resend.com.
    EMAIL_TRANSPORT: z.enum(['console', 'resend']).default('console'),
    // Who emails come from. With Resend, an address on a domain verified there, or
    // onboarding@resend.dev for testing (which only delivers to the Resend account's own address).
    EMAIL_FROM: z.string().default('Nqobizitha Foundation <no-reply@example.invalid>'),
    RESEND_API_KEY: z.string().optional(),
    // Turns away passwords found in data breaches (Have I Been Pwned's range API, which only
    // ever receives the first 5 characters of the password's SHA-1). On in production.
    BREACHED_PASSWORD_CHECK: z.enum(['true', 'false']).optional(),
    // Whether someone other than the person who wrote a change has to approve it before it goes
    // on the website. On in production.
    CONTENT_NEEDS_TWO_PEOPLE: z.enum(['true', 'false']).optional(),
    // How many proxies sit in front of the server (the host's rewrite counts as one).
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    // Long random text the website's Worker on Cloudflare has too (frontend/worker/index.js).
    // When set, the API answers only requests that carry it, and takes the visitor's address
    // from the Worker instead of counting proxies.
    PROXY_SECRET: z.string().min(32, 'must be at least 32 characters').optional(),
  })
  .superRefine((env, context) => {
    const need = (ok: boolean, path: string, message: string) => {
      if (!ok) context.addIssue({ code: 'custom', path: [path], message })
    }
    if (env.EMAIL_TRANSPORT === 'resend') {
      need(/^re_\w+/.test(env.RESEND_API_KEY ?? ''), 'RESEND_API_KEY', 'is required to send with Resend (it starts with re_)')
      need(!env.EMAIL_FROM.includes('example.invalid'), 'EMAIL_FROM', 'must be an address Resend may send from')
    }
    if (env.NODE_ENV !== 'production') return
    need(Boolean(env.DATABASE_URL), 'DATABASE_URL', 'is required in production')
    need(env.SITE_URL.startsWith('https://'), 'SITE_URL', 'must be https:// in production')
    need(env.EMAIL_TRANSPORT !== 'console', 'EMAIL_TRANSPORT', 'must send real email in production')
    need(Boolean(env.PROXY_SECRET) || env.TRUST_PROXY > 0, 'PROXY_SECRET', 'is required in production (or TRUST_PROXY, behind a host that forwards requests itself)')
  })

export type Config = ReturnType<typeof readConfig>

export function readConfig(env: NodeJS.ProcessEnv = process.env) {
  // A setting left empty in .env counts as not set.
  const parsed = schema.safeParse(
    Object.fromEntries(Object.entries(env).filter(([, value]) => value !== '')),
  )
  if (!parsed.success) {
    const lines = parsed.error.issues.map(issue => `- ${issue.path.join('.')}: ${issue.message}`)
    throw new Error(`The server's settings need fixing (see backend/.env.example):\n${lines.join('\n')}`)
  }
  const value = parsed.data
  const production = value.NODE_ENV === 'production'
  return {
    ...value,
    production,
    // Plain http://localhost can't keep a Secure cookie, so development uses another name.
    cookieSecure: production,
    cookieName: production ? '__Host-session' : 'nq_session',
    encryptionKey: Buffer.from(value.DATA_ENCRYPTION_KEY, 'base64'),
    breachedPasswordCheck: value.BREACHED_PASSWORD_CHECK
      ? value.BREACHED_PASSWORD_CHECK === 'true'
      : production,
    contentNeedsTwoPeople: value.CONTENT_NEEDS_TWO_PEOPLE
      ? value.CONTENT_NEEDS_TWO_PEOPLE === 'true'
      : production,
  }
}

/** Loads backend/.env into process.env, if it exists. Settings already set win. */
export function loadEnvFile(path = '.env') {
  try {
    process.loadEnvFile(path)
  } catch {
    // No file: the environment alone is used.
  }
}
