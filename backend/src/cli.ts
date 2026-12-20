/*
 * Jobs run by hand:
 *   npm run setup                                  makes backend/.env with a new encryption key
 *   npm run staff:add -- --email a@b.org --name "Full Name" --roles administrator
 *   npm run staff:reset-two-step -- --email a@b.org
 *   npm run nominations:window -- --opens 2027-01-10 --closes 2027-02-28
 *   npm run nominations:window -- --close          closes nominations now
 *   npm run email:test -- --to you@example.org     sends one email now, to check the settings
 *   node dist/cli.js netlify:prepare               checks Netlify's settings and updates the tables
 */
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { eq } from 'drizzle-orm'
import { checkEmail, checkName, normaliseEmail } from '../../shared/accountRules.js'
import { isStaffRole, STAFF_ROLES } from '../../shared/roles.js'
import { audit } from './audit.js'
import { loadEnvFile, readConfig } from './config.js'
import { openDatabase } from './db/index.js'
import { connect } from './db/postgres.js'
import { accounts, settings } from './db/schema.js'
import { emailHtml, makeSender } from './email.js'
import { netlifyConfig } from './netlify.js'
import { addStaff as addStaffAccount } from './routes/staff.js'
import { endSessionsOf } from './sessions.js'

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
  const unknown = roles.filter(role => !isStaffRole(role))
  if (checkEmail(values.email) || checkName(values.name) || !roles.length || unknown.length) {
    throw new Error(
      `Give --email, --name and --roles (comma-separated: ${STAFF_ROLES.join(', ')}).` +
        (unknown.length ? ` Unknown: ${unknown.join(', ')}.` : ''),
    )
  }
  const email = normaliseEmail(values.email)
  await withDatabase(async (db, config) => {
    const added = await addStaffAccount(
      db,
      { name: values.name!, email, roles },
      { detail: { by: 'command line' } },
      new Date(),
    )
    if (!added) throw new Error(`${email} has an account that isn't confirmed, or is switched off.`)
    if (added.isNew) {
      console.log(`Added ${added.account.name} (${roles.join(', ')}). We've emailed them a link to choose a password.`)
      if (!config.production) console.log(`The link, for development: ${config.SITE_URL}${added.path}`)
    } else {
      console.log(`${email} already had an account. It now has these roles too: ${roles.join(', ')}.`)
      console.log('They sign in with the same password, then set up an authenticator app if they have none.')
    }
  })
}

/** For an only administrator whose phone and recovery codes are both gone. */
async function resetTwoStep() {
  const { values } = parseArgs({ args: rest, options: { email: { type: 'string' } } })
  if (checkEmail(values.email)) throw new Error('Give --email with the address of the staff account.')
  const email = normaliseEmail(values.email)
  await withDatabase(async db => {
    await db.transaction(async tx => {
      const [account] = await tx
        .update(accounts)
        .set({ totpSecret: null, totpLastStep: null, recoveryCodes: [] })
        .where(eq(accounts.email, email))
        .returning()
      if (!account) throw new Error(`Nobody has an account with ${email}.`)
      await endSessionsOf(tx, account.id)
      await audit(tx, new Date(), {
        action: 'staff.two_step_reset',
        target: account.id,
        detail: { name: account.name, by: 'command line' },
      })
    })
  })
  console.log(`Done. ${email} sets up an authenticator app again at the next sign-in.`)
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

/** Part of every live build on Netlify: a missing setting stops the build, not the website. */
async function prepareNetlify() {
  const { DATABASE_URL } = netlifyConfig()
  const { migrate, close } = connect(DATABASE_URL!)
  try {
    await migrate()
  } finally {
    await close()
  }
  console.log('The settings are complete and the database is up to date.')
}

const commands: Record<string, () => unknown> = {
  setup,
  'staff:add': addStaff,
  'staff:reset-two-step': resetTwoStep,
  'nominations:window': nominationWindow,
  'email:test': testEmail,
  'netlify:prepare': prepareNetlify,
}

try {
  const run = commands[command ?? '']
  if (!run) throw new Error(`Unknown command. Use one of: ${Object.keys(commands).join(', ')}.`)
  await run()
} catch (error) {
  console.error((error as Error).message)
  process.exitCode = 1
}
