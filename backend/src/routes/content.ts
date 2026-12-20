/*
 * What staff publish on the website (docs/api-contract.md, sections 6 and 11): a draft is
 * written, sent for approval, then approved by someone else, which puts it on the website.
 * The website keeps its own text built in and lays what is published over it.
 */
import { and, asc, eq, inArray, isNotNull, or, sql } from 'drizzle-orm'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import {
  checkRecord,
  cleanRecord,
  CONTENT_MODULES,
  contentRules,
  MAX_PHOTO_BYTES,
  MEDIA_PATH,
  publicRecord,
  SINGLE_RECORDS,
} from '../../../shared/contentRules.js'
import { withRole, type AppContext } from '../app.js'
import { audit } from '../audit.js'
import { content, media } from '../db/schema.js'
import { check, fail, invalid, readBody, text } from '../lib/errors.js'
import { newId } from '../lib/security.js'
import type { Account } from '../sessions.js'

type Row = typeof content.$inferSelect
type RecordPath = { Params: { module: string; id: string } }

// Administrators draft, but only approvers publish (docs/backend-security-plan.md, section 1).
export const PUBLISHERS = ['approver'] as const
const WEBSITE_EDITORS = ['content_editor', 'approver', 'administrator'] as const
const AWARDS_EDITORS = ['awards_officer', 'approver', 'administrator'] as const
const editorsOf = (module: string): readonly string[] =>
  module === 'awards' ? AWARDS_EDITORS : WEBSITE_EDITORS

// Plain JavaScript rules, so say what they are here.
const modules = CONTENT_MODULES as readonly string[]
const rules = contentRules as unknown as Record<string, Record<string, object>>
const singles = SINGLE_RECORDS as Record<string, string>

const moduleOf = (name: string) => {
  if (!modules.includes(name)) throw fail(404, 'not_found')
  return name
}
const at = (module: string, id: string) => and(eq(content.module, module), eq(content.id, id))

/** Anyone: what is published and what is taken down, by section. No session, so no cookie. */
export function publicContentRoutes(app: FastifyInstance, { db }: AppContext, prefix: string) {
  app.get(`${prefix}/content`, { config: { rateLimit: false } }, async () => {
    const rows = await db
      .select({ module: content.module, id: content.id, published: content.published, hidden: content.hidden })
      .from(content)
      .where(or(eq(content.hidden, true), isNotNull(content.published)))
      .orderBy(asc(content.createdAt))
    const sections: Record<string, { items: object[]; hidden: string[] }> = {}
    for (const { module, id, published, hidden } of rows) {
      if (!modules.includes(module)) continue
      const section = (sections[module] ??= { items: [], hidden: [] })
      if (hidden) section.hidden.push(id)
      else if (published) section.items.push({ ...publicRecord(module, published), id })
    }
    return { modules: sections }
  })

  // A photo never changes once uploaded, so browsers keep it.
  app.get<{ Params: { id: string } }>(
    `${prefix}/media/:id`,
    { config: { rateLimit: false } },
    async (request, reply) => {
      const [photo] = await db.select().from(media).where(eq(media.id, request.params.id))
      if (!photo) throw fail(404, 'not_found')
      return reply
        .header('Content-Type', photo.type)
        .header('Cache-Control', 'public, max-age=31536000, immutable')
        .header('X-Content-Type-Options', 'nosniff')
        .header('Content-Security-Policy', "default-src 'none'")
        .send(Buffer.from(photo.data))
    },
  )
}

/** The photo's type from its first bytes, or '' when it isn't a WebP or JPEG. */
export function photoType(bytes: Buffer) {
  if (bytes.length < 16) return ''
  if (bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') return 'image/webp'
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  return ''
}

// Details a camera adds, which can include where the photo was taken. The admin leaves them
// out when it makes the photo smaller, so a photo that has them didn't come from there.
const hasCameraDetails = (bytes: Buffer) => bytes.includes('Exif\0\0', 0, 'latin1') || bytes.includes('EXIF', 0, 'latin1')

function readReason(value: unknown) {
  const reason = text(value).trim()
  check({ reason: reason.length < 3 ? 'missing' : reason.length > 300 ? 'too_long' : '' })
  return reason
}

export async function contentRoutes(api: FastifyInstance, { db, config, now }: AppContext) {
  const view = (row: Row, staff: Account) => ({
    module: row.module,
    id: row.id,
    draft: row.draft,
    draftStatus: row.draftStatus,
    note: row.note,
    published: row.published,
    hidden: row.hidden,
    version: row.version,
    updatedAt: row.updatedAt.toISOString(),
    // They worked on this draft, so someone else has to approve it.
    needsSomeoneElse: config.contentNeedsTwoPeople && row.draftedBy.includes(staff.id),
  })
  const record = (action: string, request: FastifyRequest, staff: Account, row: Row, detail: object = {}) => {
    const values = row.draft ?? row.published
    return audit(db, now(), {
      action: `content.${action}`,
      actor: { id: staff.id, roles: staff.roles },
      target: row.id,
      detail: { module: row.module, title: values?.title ?? values?.place ?? null, ...detail },
      ip: request.ip,
    })
  }
  const read = async (module: string, id: string) => (await db.select().from(content).where(at(module, id)))[0]

  /** The record, if it is still the version the person was looking at. */
  async function current(module: string, id: string, version: unknown) {
    if (!Number.isInteger(version)) throw invalid({ version: 'missing' })
    const row = await read(module, id)
    if (!row) throw fail(404, 'not_found')
    if (row.version !== version) throw fail(409, 'conflict')
    return row
  }

  /** Changes a record that current() or read() gave, unless someone else got there first. */
  async function change({ module, id, version }: Row, values: Partial<Row>) {
    const [row] = await db
      .update(content)
      .set({ ...values, version: version + 1, updatedAt: now() })
      .where(and(at(module, id), eq(content.version, version)))
      .returning()
    if (!row) throw fail(409, 'conflict')
    return row
  }

  async function checkedData(module: string, data: unknown) {
    if (typeof data !== 'object' || data === null || Array.isArray(data)) throw fail(400, 'bad_request')
    const extra = Object.keys(data).filter(key => !Object.hasOwn(rules[module]!, key))
    if (extra.length) throw invalid(Object.fromEntries(extra.map(key => [key, 'unexpected'])))
    const cleaned = cleanRecord(module, data) as Record<string, string>
    check(checkRecord(module, cleaned))
    if (cleaned.image?.startsWith(MEDIA_PATH)) {
      const id = cleaned.image.slice(MEDIA_PATH.length)
      const [photo] = await db.select({ id: media.id }).from(media).where(eq(media.id, id))
      if (!photo) throw invalid({ image: 'invalid' })
    }
    return cleaned
  }

  // Every section this person works on, drafts included.
  api.get('/admin/content', async request => {
    const staff = withRole(request, [...WEBSITE_EDITORS, ...AWARDS_EDITORS])
    const mine = modules.filter(module => editorsOf(module).some(role => staff.roles.includes(role)))
    const rows = await db.select().from(content).where(inArray(content.module, mine)).orderBy(asc(content.createdAt))
    return { needsTwoPeople: config.contentNeedsTwoPeople, records: rows.map(row => view(row, staff)) }
  })

  // A new draft. With `id`, a change to something built into the website.
  api.post<{ Params: { module: string } }>('/admin/content/:module', async (request, reply) => {
    const module = moduleOf(request.params.module)
    const staff = withRole(request, editorsOf(module))
    const values = readBody(request.body, ['id', 'data'])
    const only = singles[module]
    if (only ? values.id !== only : values.id !== undefined && !/^[\w-]{1,80}$/.test(text(values.id))) {
      throw invalid({ id: 'invalid' })
    }
    const draft = await checkedData(module, values.data)
    const [row] = await db
      .insert(content)
      .values({
        module,
        id: text(values.id) || newId('new'),
        draft,
        draftStatus: 'draft',
        draftedBy: [staff.id],
        createdAt: now(),
        updatedAt: now(),
      })
      .onConflictDoNothing()
      .returning()
    if (!row) throw fail(409, 'conflict')
    await record('drafted', request, staff, row)
    return reply.status(201).send({ record: view(row, staff) })
  })

  api.patch<RecordPath>('/admin/content/:module/:id', async request => {
    const module = moduleOf(request.params.module)
    const staff = withRole(request, editorsOf(module))
    const values = readBody(request.body, ['version', 'data'])
    const draft = await checkedData(module, values.data)
    const before = await current(module, request.params.id, values.version)
    const row = await change(before, {
      draft,
      draftStatus: 'draft',
      note: null,
      // A draft started afresh counts only the people who worked on this one.
      draftedBy: [...new Set([...(before.draft ? before.draftedBy : []), staff.id])],
    })
    await record('drafted', request, staff, row)
    return { record: view(row, staff) }
  })

  // Throws the draft away. What is on the website stays as it is.
  api.delete<RecordPath>('/admin/content/:module/:id', async (request, reply) => {
    const module = moduleOf(request.params.module)
    const staff = withRole(request, editorsOf(module))
    const before = await read(module, request.params.id)
    if (!before?.draft) throw fail(404, 'not_found')
    if (before.published || before.hidden) {
      await change(before, { draft: null, draftStatus: null, draftedBy: [], note: null })
    } else {
      const gone = await db
        .delete(content)
        .where(and(at(module, before.id), eq(content.version, before.version)))
        .returning({ id: content.id })
      if (!gone.length) throw fail(409, 'conflict')
    }
    await record('draft_deleted', request, staff, before)
    return reply.status(204).send()
  })

  api.post<RecordPath>('/admin/content/:module/:id/submit', async request => {
    const module = moduleOf(request.params.module)
    const staff = withRole(request, editorsOf(module))
    const { version } = readBody(request.body, ['version'])
    const before = await current(module, request.params.id, version)
    if (before.draftStatus !== 'draft') throw fail(409, 'conflict')
    const row = await change(before, { draftStatus: 'submitted', note: null })
    await record('submitted', request, staff, row)
    return { record: view(row, staff) }
  })

  api.post<RecordPath>('/admin/content/:module/:id/approve', async request => {
    const module = moduleOf(request.params.module)
    const staff = withRole(request, PUBLISHERS)
    const { version } = readBody(request.body, ['version'])
    const before = await current(module, request.params.id, version)
    if (!before.draft) throw fail(409, 'conflict')
    if (config.contentNeedsTwoPeople) {
      if (before.draftedBy.includes(staff.id)) throw fail(403, 'needs_someone_else')
      if (before.draftStatus !== 'submitted') throw fail(409, 'conflict')
    }
    // The rules may have changed since the draft was saved.
    const published = cleanRecord(module, before.draft) as Record<string, string>
    check(checkRecord(module, published))
    const row = await change(before, {
      published,
      publishedAt: now(),
      hidden: false,
      draft: null,
      draftStatus: null,
      draftedBy: [],
      note: null,
    })
    await record('published', request, staff, row, { draftedBy: before.draftedBy })
    return { record: view(row, staff) }
  })

  api.post<RecordPath>('/admin/content/:module/:id/send-back', async request => {
    const module = moduleOf(request.params.module)
    const staff = withRole(request, PUBLISHERS)
    const values = readBody(request.body, ['version', 'reason'])
    const note = readReason(values.reason)
    const before = await current(module, request.params.id, values.version)
    if (before.draftStatus !== 'submitted') throw fail(409, 'conflict')
    const row = await change(before, { draftStatus: 'draft', note })
    await record('sent_back', request, staff, row, { reason: note })
    return { record: view(row, staff) }
  })

  // Takes something off the website, whether it was published here or is built in.
  api.post<RecordPath>('/admin/content/:module/:id/withdraw', async request => {
    const module = moduleOf(request.params.module)
    const staff = withRole(request, PUBLISHERS)
    const { id } = request.params
    if (singles[module] || !/^[\w-]{1,80}$/.test(id)) throw fail(404, 'not_found')
    const values = readBody(request.body, ['reason', 'title'])
    const reason = readReason(values.reason)
    const time = now()
    const [row] = await db
      .insert(content)
      .values({ module, id, hidden: true, createdAt: time, updatedAt: time })
      .onConflictDoUpdate({
        target: [content.module, content.id],
        set: { hidden: true, updatedAt: time, version: sql`${content.version} + 1` },
      })
      .returning()
    // The API doesn't know the website's built-in text, so the admin says what it was called.
    const title = row!.published ? {} : { title: text(values.title).slice(0, 140) || null }
    await record('withdrawn', request, staff, row!, { reason, ...title })
    return { record: view(row!, staff) }
  })

  api.post<RecordPath>('/admin/content/:module/:id/restore', async request => {
    const module = moduleOf(request.params.module)
    const staff = withRole(request, PUBLISHERS)
    const { version } = readBody(request.body, ['version'])
    const row = await change(await current(module, request.params.id, version), { hidden: false })
    await record('restored', request, staff, row)
    return { record: view(row, staff) }
  })

  api.post(
    '/admin/media',
    {
      // Base64 is a third longer than the photo.
      bodyLimit: Math.ceil((MAX_PHOTO_BYTES * 4) / 3) + 1024,
      config: { rateLimit: { max: 60, timeWindow: 60 * 60_000 } },
    },
    async (request, reply) => {
      const staff = withRole(request, WEBSITE_EDITORS)
      const values = readBody(request.body, ['data', 'consent'])
      const data = Buffer.from(text(values.data), 'base64')
      const type = photoType(data)
      check({
        // Everyone who can be recognised has agreed, and a parent or guardian for a child.
        consent: values.consent === true ? '' : 'missing',
        data: !type || hasCameraDetails(data) ? 'invalid' : data.length > MAX_PHOTO_BYTES ? 'too_long' : '',
      })
      const id = newId('photo')
      await db.insert(media).values({ id, type, data, uploadedBy: staff.id, createdAt: now() })
      await audit(db, now(), {
        action: 'photo.uploaded',
        actor: { id: staff.id, roles: staff.roles },
        target: id,
        detail: { bytes: data.length, consent: true },
        ip: request.ip,
      })
      return reply.status(201).send({ url: `${MEDIA_PATH}${id}` })
    },
  )
}
