/*
 * Staff (docs/api-contract.md, sections 7 and 11). Every route checks the role itself: the
 * website hiding a section is never the protection.
 */
import { and, asc, desc, eq, getTableColumns, gte, inArray, lte, type SQL } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { withRole, type AppContext } from '../app.js'
import { audit } from '../audit.js'
import { accounts, auditLog, nominations, settings } from '../db/schema.js'
import { check, fail, readBody, text } from '../lib/errors.js'
import { findCategory, isOpen, readWindow, statusOpenToChange } from './nominations.js'

export const NOMINATION_REVIEWERS = ['awards_officer', 'approver'] as const
export const WINDOW_SETTERS = ['approver', 'administrator'] as const
export const AUDIT_READERS = ['administrator', 'approver', 'auditor'] as const
const STATUSES = ['received', 'in_review', 'accepted', 'not_accepted', 'withdrawn']

const query = (value: unknown) => (typeof value === 'string' && value ? value : undefined)
const time = (value: unknown) => {
  const given = query(value)
  if (!given) return undefined
  const at = new Date(given)
  if (Number.isNaN(at.getTime())) throw fail(400, 'bad_request')
  return at
}

export async function adminRoutes(api: FastifyInstance, { db, now }: AppContext) {
  // When nominations are open. Both null closes them.
  api.post('/admin/nominations/window', async request => {
    const staff = withRole(request, WINDOW_SETTERS)
    const values = readBody(request.body, ['opensAt', 'closesAt'])
    const moment = (value: unknown) => {
      if (value === null) return null
      const at = new Date(text(value))
      return Number.isNaN(at.getTime()) ? undefined : at
    }
    const opens = moment(values.opensAt)
    const closes = moment(values.closesAt)
    check({
      opensAt: opens === undefined || (closes && !opens) ? 'invalid' : '',
      closesAt: closes === undefined || (opens && (!closes || closes <= opens)) ? 'invalid' : '',
    })
    const at = now()
    const before = await readWindow(db)
    const value = { opensAt: opens?.toISOString() ?? null, closesAt: closes?.toISOString() ?? null }
    await db
      .insert(settings)
      .values({ key: 'nominations', value, updatedAt: at })
      .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: at } })
    await audit(db, at, {
      action: 'nominations.window_set',
      actor: { id: staff.id, roles: staff.roles },
      target: 'nominations',
      detail: { ...value, before },
      ip: request.ip,
    })
    return { ...value, open: isOpen(value, at) }
  })

  api.get('/admin/nominations', async request => {
    withRole(request, NOMINATION_REVIEWERS)
    const { category, status } = request.query as Record<string, unknown>
    const filters: SQL[] = []
    if (query(category)) {
      const number = Number(category)
      if (!findCategory(number)) throw fail(400, 'bad_request')
      filters.push(eq(nominations.categoryNumber, number))
    }
    if (query(status)) {
      if (!STATUSES.includes(String(status))) throw fail(400, 'bad_request')
      filters.push(eq(nominations.status, String(status)))
    }
    const rows = await db
      .select()
      .from(nominations)
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(asc(nominations.createdAt))
      .limit(500)
    return {
      nominations: rows.map(row => ({
        id: row.id,
        reference: row.reference,
        categoryNumber: row.categoryNumber,
        categoryTitle: findCategory(row.categoryNumber)?.title ?? null,
        nominating: row.nominating,
        nomineeName: row.nomineeName,
        nomineeCommunity: row.nomineeCommunity,
        nomineeRole: row.nomineeRole,
        reason: row.reason,
        status: row.status,
        decisionReason: row.decisionReason,
        decidedBy: row.decidedBy,
        sentAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      })),
    }
  })

  api.post<{ Params: { id: string } }>('/admin/nominations/:id/decision', async request => {
    const staff = withRole(request, NOMINATION_REVIEWERS)
    const values = readBody(request.body, ['decision', 'reason'])
    const decision = values.decision
    const reason = text(values.reason).trim()
    check({
      decision: decision === 'accept' || decision === 'decline' ? '' : 'invalid',
      // A decline always says why: the member sees it.
      reason:
        reason.length > 300 ? 'too_long' : decision === 'decline' && reason.length < 3 ? 'missing' : '',
    })
    const [before] = await db.select().from(nominations).where(eq(nominations.id, request.params.id))
    if (!before) throw fail(404, 'not_found')
    // Nobody decides on a nomination they sent.
    if (before.accountId === staff.id) throw fail(403, 'forbidden')
    const at = now()
    const status = decision === 'accept' ? 'accepted' : 'not_accepted'
    const [after] = await db
      .update(nominations)
      .set({ status, decisionReason: reason || null, decidedBy: staff.id, updatedAt: at })
      .where(and(eq(nominations.id, before.id), inArray(nominations.status, statusOpenToChange)))
      .returning()
    if (!after) throw fail(409, 'conflict')
    await audit(db, at, {
      action: 'nomination.decided',
      actor: { id: staff.id, roles: staff.roles },
      target: after.id,
      detail: { reference: after.reference, before: before.status, after: status, reason: reason || null },
      ip: request.ip,
    })
    return { nomination: { id: after.id, reference: after.reference, status: after.status } }
  })

  api.get('/admin/audit-log', async request => {
    withRole(request, AUDIT_READERS)
    const { from, to, actor, action } = request.query as Record<string, unknown>
    const filters: SQL[] = []
    const fromAt = time(from)
    const toAt = time(to)
    if (fromAt) filters.push(gte(auditLog.at, fromAt))
    if (toAt) filters.push(lte(auditLog.at, toAt))
    if (query(actor)) filters.push(eq(auditLog.actorId, String(actor)))
    if (query(action)) filters.push(eq(auditLog.action, String(action)))
    const rows = await db
      .select({ ...getTableColumns(auditLog), actorName: accounts.name })
      .from(auditLog)
      // Empty for the command line, and for someone who has closed their account.
      .leftJoin(accounts, eq(accounts.id, auditLog.actorId))
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(desc(auditLog.id))
      .limit(500)
    return {
      entries: rows.map(row => ({
        id: row.id,
        at: row.at.toISOString(),
        actorId: row.actorId,
        actorName: row.actorName,
        actorRoles: row.actorRoles,
        action: row.action,
        target: row.target,
        detail: row.detail,
      })),
    }
  })
}
