/*
 * Staff accounts (docs/api-contract.md, section 11). Administrators only, and never their own
 * account, so there is always one administrator left. The first one is made from the command
 * line (src/cli.ts), which uses addStaff() too.
 */
import { and, arrayOverlaps, asc, eq } from 'drizzle-orm'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import { checkEmail, checkName, normaliseEmail } from '../../../shared/accountRules.js'
import { isStaffRole, STAFF_ROLES } from '../../../shared/roles.js'
import { withRole, type AppContext } from '../app.js'
import { audit, type AuditEntry } from '../audit.js'
import type { Db } from '../db/postgres.js'
import { accounts } from '../db/schema.js'
import { emails, queueEmail } from '../email.js'
import { check, fail, readBody, text } from '../lib/errors.js'
import { newId } from '../lib/security.js'
import { endSessionsOf, type Account } from '../sessions.js'
import { accountLimits, makeLink } from './accounts.js'

/**
 * Gives someone a staff account. Someone new is emailed a link to choose a password (`path`);
 * someone who already has an account keeps it and gets the roles as well. Null when their
 * account can't be used: not confirmed yet, or switched off.
 */
export async function addStaff(
  db: Db,
  person: { name: string; email: string; roles: string[] },
  entry: Omit<AuditEntry, 'action' | 'target'>,
  now: Date,
) {
  const email = normaliseEmail(person.email)
  const name = person.name.trim()
  return db.transaction(async tx => {
    const id = newId('acc')
    const [made] = await tx
      .insert(accounts)
      // Verified, with no password yet: they choose one from the emailed link.
      .values({ id, name, email, emailVerifiedAt: now, roles: ['member', ...person.roles], createdAt: now })
      .onConflictDoNothing({ target: accounts.email })
      .returning()
    let account = made
    let path = ''
    if (made) {
      path = `/reset-password?token=${await makeLink(tx, 'reset', id, accountLimits.staffWelcomeLink, now)}`
      await queueEmail(tx, email, emails.staffWelcome(name, path), now)
    } else {
      const [existing] = await tx.select().from(accounts).where(eq(accounts.email, email)).for('update')
      if (!existing?.emailVerifiedAt || !existing.active) return null
      const roles = [...new Set([...existing.roles, ...person.roles])]
      ;[account] = await tx.update(accounts).set({ roles }).where(eq(accounts.id, existing.id)).returning()
      // They sign in again, with a code this time.
      await endSessionsOf(tx, existing.id)
      await queueEmail(tx, email, emails.staffAdded(existing.name), now)
    }
    await audit(tx, now, {
      ...entry,
      action: 'staff.added',
      target: account!.id,
      detail: { ...entry.detail, name: account!.name, roles: person.roles },
    })
    return { account: account!, path, isNew: Boolean(made) }
  })
}

const view = (account: Account) => ({
  id: account.id,
  name: account.name,
  email: account.email,
  roles: account.roles.filter(isStaffRole),
  active: account.active,
  // Whether they have chosen a password and set up the authenticator app.
  hasPassword: Boolean(account.passwordHash),
  twoStep: Boolean(account.totpSecret),
})

const isStaffAccount = arrayOverlaps(accounts.roles, [...STAFF_ROLES])

function readRoles(value: unknown) {
  const roles = Array.isArray(value) ? [...new Set(value.map(String))] : []
  return { roles, problem: !roles.length ? 'missing' : roles.every(isStaffRole) ? '' : 'invalid' }
}

type One = { Params: { id: string } }

export async function staffRoutes(api: FastifyInstance, { db, now }: AppContext) {
  const administrator = (request: FastifyRequest) => withRole(request, ['administrator'])

  api.get('/admin/staff', async request => {
    administrator(request)
    const rows = await db.select().from(accounts).where(isStaffAccount).orderBy(asc(accounts.createdAt))
    return { staff: rows.map(view) }
  })

  api.post(
    '/admin/staff',
    { config: { rateLimit: { max: 20, timeWindow: 60 * 60_000 } } },
    async (request, reply) => {
      const me = administrator(request)
      const values = readBody(request.body, ['name', 'email', 'roles'])
      const { roles, problem } = readRoles(values.roles)
      check({ name: checkName(values.name), email: checkEmail(values.email), roles: problem })
      // Nobody changes their own roles.
      if (normaliseEmail(text(values.email)) === me.email) throw fail(403, 'forbidden')
      const added = await addStaff(
        db,
        { name: text(values.name), email: text(values.email), roles },
        { actor: { id: me.id, roles: me.roles }, ip: request.ip },
        now(),
      )
      if (!added) throw fail(409, 'account_not_ready')
      return reply.status(201).send({ staff: view(added.account), isNew: added.isNew })
    },
  )

  /** Changes someone else's staff account, signs them out everywhere and writes it down. */
  async function change(request: FastifyRequest<One>, action: string, values: Partial<Account>, detail: object = {}) {
    const me = administrator(request)
    const { id } = request.params
    if (id === me.id) throw fail(403, 'forbidden')
    return db.transaction(async tx => {
      const [before] = await tx
        .select()
        .from(accounts)
        .where(and(eq(accounts.id, id), isStaffAccount))
        .for('update')
      if (!before) throw fail(404, 'not_found')
      const [after] = await tx.update(accounts).set(values).where(eq(accounts.id, id)).returning()
      await endSessionsOf(tx, id)
      await audit(tx, now(), {
        action,
        actor: { id: me.id, roles: me.roles },
        target: id,
        detail: { name: before.name, ...(values.roles ? { before: before.roles.filter(isStaffRole) } : {}), ...detail },
        ip: request.ip,
      })
      return { staff: view(after!) }
    })
  }

  api.patch<One>('/admin/staff/:id', async request => {
    administrator(request)
    const { roles, problem } = readRoles(readBody(request.body, ['roles']).roles)
    check({ roles: problem })
    return change(request, 'staff.roles_changed', { roles: ['member', ...roles] }, { after: roles })
  })

  // For someone who lost their phone and recovery codes. Check who they are another way first.
  api.post<One>('/admin/staff/:id/reset-two-step', async request => {
    readBody(request.body, [])
    return change(request, 'staff.two_step_reset', { totpSecret: null, totpLastStep: null, recoveryCodes: [] })
  })
  api.post<One>('/admin/staff/:id/deactivate', async request => {
    readBody(request.body, [])
    return change(request, 'staff.deactivated', { active: false })
  })
  api.post<One>('/admin/staff/:id/activate', async request => {
    readBody(request.body, [])
    return change(request, 'staff.activated', { active: true })
  })

  // A new link for someone who hasn't chosen a password yet.
  api.post<One>('/admin/staff/:id/send-link', async request => {
    const me = administrator(request)
    readBody(request.body, [])
    const [person] = await db
      .select()
      .from(accounts)
      .where(and(eq(accounts.id, request.params.id), isStaffAccount))
    if (!person) throw fail(404, 'not_found')
    if (person.passwordHash || !person.active) throw fail(409, 'conflict')
    const at = now()
    await db.transaction(async tx => {
      const token = await makeLink(tx, 'reset', person.id, accountLimits.staffWelcomeLink, at)
      await queueEmail(tx, person.email, emails.staffWelcome(person.name, `/reset-password?token=${token}`), at)
      await audit(tx, at, {
        action: 'staff.link_sent',
        actor: { id: me.id, roles: me.roles },
        target: person.id,
        detail: { name: person.name },
        ip: request.ip,
      })
    })
    return { staff: view(person) }
  })
}
