/*
 * Jobs run by hand:
 *   npm run setup                                  makes backend/.env with a new encryption key
 *   npm run staff:add -- --email a@b.org --name "Full Name" --roles administrator
 *   npm run nominations:window -- --opens 2027-01-10 --closes 2027-02-28
 *   npm run nominations:window -- --close          closes nominations now
 *   npm run email:test -- --to you@example.org     sends one email now, to check the settings
 */
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { checkEmail, checkName, normaliseEmail } from '../../shared/accountRules.js'
import { audit } from './audit.js'
import { loadEnvFile, readConfig } from './config.js'
import { openDatabase } from './db/index.js'
import { accounts, settings } from './db/schema.js'
import { emailHtml, emails, makeSender, queueEmail } from './email.js'
import { newId } from './lib/security.js'
import { accountLimits, makeLink } from './routes/accounts.js'
import { STAFF_ROLES } from './sessions.js'

const [command, ...rest] = process.argv.slice(2)

function setup() {
  if (existsSync('.env')) {
    console.log('backend/.env is already there. Nothing changed.')
    return
  }
  const example = readFileSync('.env.example', 'utf8')
  const key = randomBytes(32).toString('base64')
  writeFileSync('.env', example.replace(/^DATA_ENCRYPTION_KEY=.*$/m, `DATA_ENCRYPTION_KEY=${key}`), { mode: 0o600 })
  console.log('Made backend/.env with a new encryption key. Keep it secret, and never commit it.')
}

async function withDatabase(job: (db: Awaited<ReturnType<typeof openDatabase>>['db'], config: ReturnType<typeof readConfig>) => Promise<void>) {
  loadEnvFile()
  const config = readConfig()
  const { db, close } = await openDatabase({ databaseUrl: config.DATABASE_URL, pgliteDir: config.PGLITE_DIR })
  try {
    await job(db, config)
  } finally {
    await close()
  }
}

async function addStaff() {
  const { values } = parseArgs({
    args: rest,
    options: { email: { type: 'string' }, name: { type: 'string' }, roles: { type: 'string' } },
  })
  const roles = (values.roles ?? '').split(',').map(role => role.trim()).filter(Boolean)
  const unknown = roles.filter(role => !(STAFF_ROLES as readonly string[]).includes(role))
  if (checkEmail(values.email) || checkName(values.name) || !roles.length || unknown.length) {
    throw new Error(
      `Give --email, --name and --roles (comma-separated: ${STAFF_ROLES.join(', ')}).` +
        (unknown.length ? ` Unknown: ${unknown.join(', ')}.` : ''),
    )
  }
  const email = normaliseEmail(values.email)
  await withDatabase(async (db, config) => {
    const now = new Date()
    const id = newId('acc')
    const name = values.name!.trim()
    await db.transaction(async tx => {
      // A verified account with no password yet: they choose one from the emailed link.
      const [made] = await tx
        .insert(accounts)
        .values({ id, name, email, emailVerifiedAt: now, roles: ['member', ...roles], createdAt: now })
        .onConflictDoNothing({ target: accounts.email })
        .returning()
      if (!made) throw new Error(`${email} already has an account.`)
      const token = await makeLink(tx, 'reset', id, accountLimits.staffWelcomeLink, now)
      const path = `/reset-password?token=${token}`
      await queueEmail(tx, email, emails.staffWelcome(name, path), now)
      await audit(tx, now, { action: 'staff.added', target: id, detail: { roles, by: 'command line' } })
      console.log(`Added ${name} (${roles.join(', ')}). We've emailed them a link to choose a password.`)
      if (!config.production) console.log(`The link, for development: ${config.SITE_URL}${path}`)
    })
  })
}

async function nominationWindow() {
  const { values } = parseArgs({
    args: rest,
    options: { opens: { type: 'string' }, closes: { type: 'string' }, close: { type: 'boolean' } },
  })
  const now = new Date()
  const opens = values.close ? null : values.opens ? new Date(values.opens) : now
  const closes = values.close ? null : values.closes ? new Date(values.closes) : null
  if (!values.close && (!closes || Number.isNaN(closes.getTime()) || !opens || Number.isNaN(opens.getTime()) || closes <= opens)) {
    throw new Error('Give --closes (and --opens, or it opens now) as dates, closing after opening. Or --close.')
  }
  const value = { opensAt: opens?.toISOString() ?? null, closesAt: closes?.toISOString() ?? null }
  await withDatabase(async db => {
    await db
      .insert(settings)
      .values({ key: 'nominations', value, updatedAt: now })
      .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } })
    await audit(db, now, { action: 'nominations.window_set', target: 'nominations', detail: { ...value, by: 'command line' } })
  })
  console.log(values.close ? 'Nominations are closed.' : `Nominations open ${value.opensAt} and close ${value.closesAt}.`)
}

async function testEmail() {
  const { values } = parseArgs({ args: rest, options: { to: { type: 'string' } } })
  if (checkEmail(values.to)) throw new Error('Give --to with the address to send the test email to.')
  loadEnvFile()
  const config = readConfig()
  const text = 'This is a test from the Nqobizitha Foundation website. If you can read it, emails from the website are working.'
  const url = `${config.SITE_URL}/sign-in`
  // Straight to the email service, without the outbox, so it can run while the API does.
  await makeSender(config, line => console.log(line))({
    to: normaliseEmail(values.to),
    subject: 'A test email from the Nqobizitha website',
    text: `${text}\n\nSign in: ${url}\n\nNqobizitha Foundation`,
    html: emailHtml(text, { label: 'Sign in', url }),
  })
  console.log(
    config.EMAIL_TRANSPORT === 'resend'
      ? `Resend accepted it. Check the inbox of ${normaliseEmail(values.to)} (and the spam folder).`
      : 'EMAIL_TRANSPORT is console, so it was printed above, not sent.',
  )
}

const commands: Record<string, () => unknown> = {
  setup,
  'staff:add': addStaff,
  'nominations:window': nominationWindow,
  'email:test': testEmail,
}

try {
  const run = commands[command ?? '']
  if (!run) throw new Error(`Unknown command. Use one of: ${Object.keys(commands).join(', ')}.`)
  await run()
} catch (error) {
  console.error((error as Error).message)
  process.exitCode = 1
}
