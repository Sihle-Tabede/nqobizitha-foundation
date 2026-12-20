import { eq } from 'drizzle-orm'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanUp } from '../src/cleanup.js'
import { media } from '../src/db/schema.js'
import { API, signInStaff, startApi } from './helpers.js'

let api: Awaited<ReturnType<typeof startApi>>
beforeEach(async () => {
  api = await startApi({ CONTENT_NEEDS_TWO_PEOPLE: 'true' })
})
afterEach(async () => {
  await api.close()
})

const event = {
  title: 'Winter hike',
  when: 'Saturday 3 July 2027',
  location: 'Pongola',
  description: 'A made-up event for this test.',
}
const changed = (code: string, fields?: object) => ({ body: { error: { code, ...(fields && { fields }) } } })
const published = async () => (await api.browser().get('/content')).body.modules
// The smallest thing with a WebP's first bytes.
const webp = (extra = '') => Buffer.from(`RIFF\x10\0\0\0WEBPVP8 ${extra}`, 'latin1').toString('base64')

describe('publishing', () => {
  it('takes a draft through approval by someone else onto the website', async () => {
    const editor = await signInStaff(api, 'editor@example.org', ['content_editor'])
    const approver = await signInStaff(api, 'approver@example.org', ['approver'])

    const draft = await editor.person.post('/admin/content/events', { data: event })
    expect(draft).toMatchObject({ status: 201, body: { record: { draftStatus: 'draft', version: 1 } } })
    const path = `/admin/content/events/${draft.body.record.id}`
    expect(await published()).toEqual({})

    // Nothing is published before it is sent for approval, or by someone without the role.
    expect(await approver.person.post(`${path}/approve`, { version: 1 })).toMatchObject({ status: 409 })
    expect(await editor.person.post(`${path}/approve`, { version: 1 })).toMatchObject({ status: 403 })

    expect((await editor.person.post(`${path}/submit`, { version: 1 })).body.record).toMatchObject({ draftStatus: 'submitted', version: 2 })
    expect(await approver.person.post(`${path}/send-back`, { version: 2, reason: '' })).toMatchObject({ status: 422 })
    const back = await approver.person.post(`${path}/send-back`, { version: 2, reason: 'Which Saturday?' })
    expect(back.body.record).toMatchObject({ draftStatus: 'draft', note: 'Which Saturday?' })

    await editor.person.patch(path, { version: 3, data: { ...event, when: 'Saturday 10 July 2027' } })
    await editor.person.post(`${path}/submit`, { version: 4 })
    const live = await approver.person.post(`${path}/approve`, { version: 5 })
    expect(live.body.record).toMatchObject({ draft: null, hidden: false, published: { when: 'Saturday 10 July 2027' } })
    expect((await published()).events.items).toEqual([expect.objectContaining({ title: 'Winter hike', when: 'Saturday 10 July 2027' })])

    const log = await approver.person.get('/admin/audit-log')
    expect(log.body.entries.map((entry: any) => entry.action).slice(0, 2)).toEqual(['content.published', 'content.submitted'])
    expect(log.body.entries[0]).toMatchObject({ actorName: 'approver', detail: { module: 'events', title: 'Winter hike' } })
  })

  it('doesn’t let anyone approve a draft they worked on, even the last to touch it', async () => {
    const one = await signInStaff(api, 'one@example.org', ['administrator', 'approver'])
    const two = await signInStaff(api, 'two@example.org', ['approver'])
    const three = await signInStaff(api, 'three@example.org', ['approver'])
    const { body } = await one.person.post('/admin/content/events', { data: event })
    const path = `/admin/content/events/${body.record.id}`
    await two.person.patch(path, { version: 1, data: event })
    await two.person.post(`${path}/submit`, { version: 2 })
    for (const { person } of [one, two]) {
      expect(await person.post(`${path}/approve`, { version: 3 })).toMatchObject({ status: 403, ...changed('needs_someone_else') })
    }
    expect((await three.person.post(`${path}/approve`, { version: 3 })).status).toBe(200)
  })

  it('lets one person publish where the settings say so', async () => {
    await api.close()
    api = await startApi({ CONTENT_NEEDS_TWO_PEOPLE: 'false' })
    const { person } = await signInStaff(api, 'admin@example.org', ['administrator'])
    const approver = await signInStaff(api, 'approver@example.org', ['approver'])
    const first = await person.post('/admin/content/events', { data: event })
    // Being an administrator isn't enough to publish.
    expect((await person.post(`/admin/content/events/${first.body.record.id}/approve`, { version: 1 })).status).toBe(403)
    const { body } = await approver.person.post('/admin/content/events', { data: event })
    expect((await approver.person.post(`/admin/content/events/${body.record.id}/approve`, { version: 1 })).status).toBe(200)
  })

  it('turns away a change to a version that has moved on', async () => {
    const { person } = await signInStaff(api, 'editor@example.org', ['content_editor'])
    const { body } = await person.post('/admin/content/events', { data: event })
    const path = `/admin/content/events/${body.record.id}`
    expect((await person.patch(path, { version: 1, data: event })).status).toBe(200)
    expect(await person.patch(path, { version: 1, data: event })).toMatchObject({ status: 409, ...changed('conflict') })
    expect(await person.patch(path, { data: event })).toMatchObject({ status: 422 })
  })

  it('checks every answer', async () => {
    const { person } = await signInStaff(api, 'editor@example.org', ['content_editor'])
    const send = (data: object) => person.post('/admin/content/events', { data })
    expect(await send({ ...event, title: ' ', date: '2027-02-30' })).toMatchObject({ status: 422, ...changed('validation_failed', { title: 'missing', date: 'invalid' }) })
    expect(await send({ ...event, roles: 'administrator' })).toMatchObject(changed('validation_failed', { roles: 'unexpected' }))
    for (const image of ['https://example.org/a.webp', 'javascript:alert(1)', '/images/../x', '/api/v1/media/photo_none']) {
      expect(await send({ ...event, image, imageAlt: 'A photo' })).toMatchObject(changed('validation_failed', { image: 'invalid' }))
    }
    expect(await send({ ...event, image: '/images/activities/walk-road.webp' })).toMatchObject(changed('validation_failed', { imageAlt: 'missing' }))
    expect(await person.post('/admin/content/nothing', { data: event })).toMatchObject({ status: 404 })
    expect(await person.post('/admin/content/foundation', { id: 'another', data: {} })).toMatchObject(changed('validation_failed', { id: 'invalid' }))
  })

  it('takes things down, built-in ones too, and puts them back', async () => {
    const approver = await signInStaff(api, 'approver@example.org', ['approver'])
    const down = await approver.person.post('/admin/content/events/boxing/withdraw', { reason: 'Called off', title: 'Boxing' })
    expect(down.body.record).toMatchObject({ hidden: true, published: null })
    expect((await published()).events).toEqual({ items: [], hidden: ['boxing'] })
    await approver.person.post('/admin/content/events/boxing/restore', { version: 1 })
    expect(await published()).toEqual({})
    expect(await approver.person.post('/admin/content/foundation/foundation-profile/withdraw', { reason: 'No' })).toMatchObject({ status: 404 })
  })

  it('keeps each role to its own sections, and everyone else out', async () => {
    const officer = await signInStaff(api, 'officer@example.org', ['awards_officer'])
    const winner = { title: 'Sample', category: 'Music', year: '2025', description: 'A note for staff.' }
    expect(await officer.person.post('/admin/content/events', { data: event })).toMatchObject({ status: 403 })
    const made = await officer.person.post('/admin/content/awards', { data: winner })
    expect(made.status).toBe(201)

    const editor = await signInStaff(api, 'editor@example.org', ['content_editor'])
    expect((await editor.person.get('/admin/content')).body.records).toEqual([])
    const auditor = await signInStaff(api, 'auditor@example.org', ['auditor'])
    expect((await auditor.person.get('/admin/content')).status).toBe(403)
    expect((await api.browser().get('/admin/content')).status).toBe(401)

    // Notes for staff never reach the website.
    const approver = await signInStaff(api, 'approver@example.org', ['approver'])
    const path = `/admin/content/awards/${made.body.record.id}`
    await officer.person.post(`${path}/submit`, { version: 1 })
    await approver.person.post(`${path}/approve`, { version: 2 })
    expect(JSON.stringify(await published())).not.toContain('A note for staff.')
  })

  it('deletes a draft without touching what is on the website', async () => {
    const { person } = await signInStaff(api, 'editor@example.org', ['content_editor'])
    const { body } = await person.post('/admin/content/events', { data: event })
    expect((await person.delete(`/admin/content/events/${body.record.id}`)).status).toBe(204)
    expect((await person.get('/admin/content')).body.records).toEqual([])
    expect((await person.delete('/admin/content/events/boxing')).status).toBe(404)
  })
})

describe('photos', () => {
  it('keeps a photo and serves it to anyone, for browsers to keep', async () => {
    const { person } = await signInStaff(api, 'editor@example.org', ['content_editor'])
    expect(await person.post('/admin/media', { data: webp() })).toMatchObject(changed('validation_failed', { consent: 'missing' }))
    for (const data of [Buffer.from('<svg onload="alert(1)"></svg>').toString('base64'), webp('EXIF'), '']) {
      expect(await person.post('/admin/media', { data, consent: true })).toMatchObject(changed('validation_failed', { data: 'invalid' }))
    }
    const { status, body } = await person.post('/admin/media', { data: webp(), consent: true })
    expect(status).toBe(201)
    const photo = await api.app.inject({ url: body.url })
    expect(photo.headers).toMatchObject({ 'content-type': 'image/webp', 'x-content-type-options': 'nosniff' })
    expect(photo.headers['cache-control']).toContain('immutable')
    expect(photo.rawPayload.toString('base64')).toBe(webp())
    expect((await api.app.inject({ url: `${API}/media/none` })).statusCode).toBe(404)
  })

  it('needs a staff role', async () => {
    const { person } = await signInStaff(api, 'auditor@example.org', ['auditor'])
    expect((await person.post('/admin/media', { data: webp(), consent: true })).status).toBe(403)
  })

  it('tidies away photos nothing uses after a week', async () => {
    const { person } = await signInStaff(api, 'editor@example.org', ['content_editor'])
    const used = (await person.post('/admin/media', { data: webp(), consent: true })).body.url
    await person.post('/admin/media', { data: webp(), consent: true })
    const kept = await person.post('/admin/content/events', { data: { ...event, image: used, imageAlt: 'A photo' } })
    expect(kept.status).toBe(201)
    await cleanUp(api.db, api.clock.now())
    expect(await api.db.select().from(media)).toHaveLength(2)
    api.clock.forward(8 * 24 * 3600_000)
    await cleanUp(api.db, api.clock.now())
    expect(await api.db.select({ id: media.id }).from(media)).toEqual([{ id: used.split('/').at(-1) }])
    expect(await api.db.select().from(media).where(eq(media.id, 'none'))).toEqual([])
  })
})
