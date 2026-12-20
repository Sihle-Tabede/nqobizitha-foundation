import { randomBytes } from 'node:crypto'
import { desc, eq } from 'drizzle-orm'
import { generateSync } from 'otplib'
import { buildApp } from '../src/app.js'
import { readConfig } from '../src/config.js'
import { openDatabase, type Db } from '../src/db/index.js'
import { accounts, emailOutbox, settings } from '../src/db/schema.js'
import { decrypt, hashPassword, newId } from '../src/lib/security.js'

export const API = '/api/v1'
export const START = new Date('2026-12-16T09:00:00.000Z')

/** A fresh API with an empty database in memory and a clock the test moves. */
export async function startApi(settings: Record<string, string> = {}) {
  const config = readConfig({
    NODE_ENV: 'test',
    DATA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    BREACHED_PASSWORD_CHECK: 'false',
    ...settings,
  })
  const { db, close } = await openDatabase({ pgliteDir: 'memory' })
  let at = START.getTime()
  const clock = {
    now: () => new Date(at),
    forward: (ms: number) => {
      at += ms
    },
  }
  const app = await buildApp({ db, config, now: clock.now })
  return {
    app,
    db,
    config,
    clock,
    /** A browser: keeps its cookies and its CSRF token, like src/lib/api.js. */
    browser: () => browser(app),
    close: async () => {
      await app.close()
      await close()
    },
  }
}

type Answer = { status: number; body: any; headers: Record<string, unknown> }

export function browser(app: Awaited<ReturnType<typeof buildApp>>) {
  const jar = new Map<string, string>()
  let csrfToken = ''
  async function call(
    method: string,
    path: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ): Promise<Answer> {
    const response = await app.inject({
      method: method as 'GET',
      url: `${API}${path}`,
      headers: {
        ...(jar.size ? { cookie: [...jar].map(([name, value]) => `${name}=${value}`).join('; ') } : {}),
        ...(method !== 'GET' && csrfToken ? { 'x-csrf-token': csrfToken } : {}),
        ...headers,
      },
      ...(body === undefined ? {} : { payload: body as object }),
    })
    for (const cookie of response.cookies) {
      if (cookie.maxAge === 0 || cookie.value === '') jar.delete(cookie.name)
      else jar.set(cookie.name, cookie.value)
    }
    const data = response.body ? JSON.parse(response.body) : null
    if (typeof data?.csrfToken === 'string') csrfToken = data.csrfToken
    return { status: response.statusCode, body: data, headers: response.headers }
  }
  return {
    call,
    get: (path: string) => call('GET', path),
    post: (path: string, body?: unknown, headers?: Record<string, string>) => call('POST', path, body, headers),
    patch: (path: string, body?: unknown) => call('PATCH', path, body),
    delete: (path: string) => call('DELETE', path),
    jar,
    forgetToken: () => {
      csrfToken = ''
    },
  }
}

/** The newest email to an address, and the token in its link if it has one. */
export async function lastEmailTo(db: Db, to: string) {
  const [email] = await db.select().from(emailOutbox).where(eq(emailOutbox.to, to)).orderBy(desc(emailOutbox.id)).limit(1)
  const token = email?.linkUrl ? new URL(email.linkUrl, 'http://x').searchParams.get('token') : null
  return { email, token }
}

export async function emailsTo(db: Db, to: string) {
  return db.select().from(emailOutbox).where(eq(emailOutbox.to, to))
}

/** Adds a confirmed account straight to the database. */
export async function addAccount(
  db: Db,
  { email, password = 'a long sample password', roles = ['member'], name = 'Test Person' }: { email: string; password?: string; roles?: string[]; name?: string },
) {
  const id = newId('acc')
  await db.insert(accounts).values({
    id,
    name,
    email,
    emailVerifiedAt: START,
    passwordHash: await hashPassword(password),
    roles,
    createdAt: START,
  })
  return { id, email, password }
}

/** The code an authenticator app would show now, for a secret in the clear. */
export const appCode = (secret: string, at: Date) => generateSync({ secret, epoch: Math.floor(at.getTime() / 1000) })

export async function storedSecret(db: Db, key: Buffer, accountId: string) {
  const [row] = await db.select({ secret: accounts.totpSecret }).from(accounts).where(eq(accounts.id, accountId))
  return decrypt(row!.secret!, key)
}

export async function openNominations(db: Db, opensAt: Date, closesAt: Date) {
  await db.insert(settings).values({ key: 'nominations', value: { opensAt: opensAt.toISOString(), closesAt: closesAt.toISOString() } })
}

export async function signIn(api: Awaited<ReturnType<typeof startApi>>, email: string, password: string) {
  const person = api.browser()
  await person.get('/session')
  const answer = await person.post('/auth/sign-in', { email, password })
  return { person, answer }
}

/** A staff member signed in through the code step. */
export async function signInStaff(api: Awaited<ReturnType<typeof startApi>>, email: string, roles: string[]) {
  const account = await addAccount(api.db, { email, roles: ['member', ...roles], name: email.split('@')[0] })
  const { person, answer } = await signIn(api, account.email, account.password)
  await person.post('/auth/mfa/setup/confirm', { code: appCode(answer.body.setup.secret, api.clock.now()) })
  return { ...account, person }
}
