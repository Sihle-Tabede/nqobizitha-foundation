/*
 * Nominations (docs/api-contract.md, section 7). A signed-in member sends one; staff decide on
 * it (routes/admin.ts). Nominations open and close on the dates in the `nominations` setting,
 * which `npm run nominations:window` sets.
 */
import { and, desc, eq, inArray } from 'drizzle-orm'
import type { FastifyInstance } from 'fastify'
import { awardCategories2026 } from '../../../shared/awardCategories2026.js'
import { checkNomination, NOMINATION_FIELDS, windowIsOpen } from '../../../shared/nominationRules.js'
import { signedIn, type AppContext } from '../app.js'
import { audit } from '../audit.js'
import type { Db } from '../db/postgres.js'
import { nominations, settings } from '../db/schema.js'
import { emails, queueEmail } from '../email.js'
import { check, fail, readBody, text } from '../lib/errors.js'
import { newId, newReference } from '../lib/security.js'

type Category = { number: number; title: string; requirements: string[] }
const categories = awardCategories2026 as Category[]
export const findCategory = (number: unknown) => categories.find(category => category.number === number)

export type NominationWindow = { opensAt: string | null; closesAt: string | null }

export async function readWindow(db: Db): Promise<NominationWindow> {
  const [row] = await db.select().from(settings).where(eq(settings.key, 'nominations'))
  const value = (row?.value ?? {}) as Partial<NominationWindow>
  return { opensAt: value.opensAt ?? null, closesAt: value.closesAt ?? null }
}

export const isOpen = (window: NominationWindow, at: Date) => windowIsOpen(window, at.getTime())

export const statusOpenToChange = ['received', 'in_review']

/** What the member sees of their own nomination. */
export const ownView = (row: typeof nominations.$inferSelect) => ({
  id: row.id,
  reference: row.reference,
  categoryNumber: row.categoryNumber,
  categoryTitle: findCategory(row.categoryNumber)?.title ?? null,
  nominating: row.nominating,
  nomineeName: row.nomineeName,
  status: row.status,
  reason: row.status === 'not_accepted' ? row.decisionReason : null,
  sentAt: row.createdAt.toISOString(),
})

const sentView = (row: typeof nominations.$inferSelect) => ({
  nomination: { id: row.id, reference: row.reference, status: row.status, sentAt: row.createdAt.toISOString() },
})

export async function nominationRoutes(api: FastifyInstance, { db, now }: AppContext) {
  api.get('/nominations/window', async () => {
    const window = await readWindow(db)
    return { ...window, open: isOpen(window, now()) }
  })

  api.post('/nominations', { config: { rateLimit: { max: 30, timeWindow: 60 * 60_000 } } }, async (request, reply) => {
    const account = signedIn(request)
    const key = request.headers['idempotency-key']
    if (typeof key !== 'string' || !/^[\w-]{8,100}$/.test(key)) throw fail(400, 'bad_request')

    // The same key gives the same answer, so a retry never sends it twice.
    const sameKey = async () =>
      (
        await db
          .select()
          .from(nominations)
          .where(and(eq(nominations.accountId, account.id), eq(nominations.idempotencyKey, key)))
      )[0]
    const earlier = await sameKey()
    if (earlier) return reply.status(201).send(sentView(earlier))

    const values = readBody(request.body, NOMINATION_FIELDS)
    const category = findCategory(values.categoryNumber)
    // The same rules as the form (shared/nominationRules.js).
    check(checkNomination(values, category))

    const at = now()
    if (!isOpen(await readWindow(db), at)) throw fail(409, 'nominations_closed')

    const row = await db.transaction(async tx => {
      const [inserted] = await tx
        .insert(nominations)
        .values({
          id: newId('nom'),
          reference: newReference('NOM'),
          accountId: account.id,
          categoryNumber: category!.number,
          nominating: text(values.nominating),
          nomineeName: text(values.nomineeName).trim(),
          nomineeCommunity: text(values.nomineeCommunity).trim(),
          nomineeRole: text(values.nomineeRole).trim(),
          reason: text(values.reason).trim(),
          idempotencyKey: key,
          createdAt: at,
          updatedAt: at,
        })
        .onConflictDoNothing({ target: [nominations.accountId, nominations.idempotencyKey] })
        .returning()
      if (!inserted) return null
      await queueEmail(tx, account.email, emails.nominationReceived(inserted.reference, inserted.nomineeName), at)
      await audit(tx, at, {
        action: 'nomination.sent',
        actor: { id: account.id, roles: account.roles },
        target: inserted.id,
        detail: { reference: inserted.reference, categoryNumber: inserted.categoryNumber },
        ip: request.ip,
      })
      return inserted
    })
    // Another request with the same key got there first.
    const result = row ?? (await sameKey())
    if (!result) throw fail(409, 'conflict')
    return reply.status(201).send(sentView(result))
  })

  api.get('/nominations/mine', async request => {
    const account = signedIn(request)
    const rows = await db
      .select()
      .from(nominations)
      .where(eq(nominations.accountId, account.id))
      .orderBy(desc(nominations.createdAt))
    return { nominations: rows.map(ownView) }
  })

  api.post<{ Params: { id: string } }>('/nominations/:id/withdraw', async request => {
    const account = signedIn(request)
    readBody(request.body, [])
    const at = now()
    const [row] = await db
      .update(nominations)
      .set({ status: 'withdrawn', updatedAt: at })
      .where(
        and(
          eq(nominations.id, request.params.id),
          eq(nominations.accountId, account.id),
          inArray(nominations.status, statusOpenToChange),
        ),
      )
      .returning()
    if (!row) {
      const [mine] = await db
        .select({ id: nominations.id })
        .from(nominations)
        .where(and(eq(nominations.id, request.params.id), eq(nominations.accountId, account.id)))
      // Someone else's nomination is "not found"; one of theirs already decided is a conflict.
      throw mine ? fail(409, 'conflict') : fail(404, 'not_found')
    }
    await audit(db, at, {
      action: 'nomination.withdrawn',
      actor: { id: account.id, roles: account.roles },
      target: row.id,
      detail: { reference: row.reference },
      ip: request.ip,
    })
    return { nomination: ownView(row) }
  })
}
