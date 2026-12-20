import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { addAccount, lastEmailTo, signIn, signInStaff, START, startApi } from './helpers.js'

let api: Awaited<ReturnType<typeof startApi>>
beforeEach(async () => {
  api = await startApi()
})
afterEach(async () => {
  await api.close()
})

const admin = () => signInStaff(api, 'admin@example.org', ['administrator'])
const newPerson = { name: 'New Person', email: 'new@example.org', roles: ['content_editor'] }

describe('staff accounts', () => {
  it('adds someone, who chooses a password from the emailed link', async () => {
    const { person } = await admin()
    const added = await person.post('/admin/staff', newPerson)
    expect(added).toMatchObject({ status: 201, body: { isNew: true, staff: { roles: ['content_editor'], hasPassword: false } } })
    expect(JSON.stringify(added.body)).not.toContain('token')

    const { token } = await lastEmailTo(api.db, newPerson.email)
    const visitor = api.browser()
    await visitor.get('/session')
    expect((await visitor.post('/auth/password/reset', { token, password: 'four quiet purple lamps' })).status).toBeLessThan(300)
    const { answer } = await signIn(api, newPerson.email, 'four quiet purple lamps')
    expect(answer.body.status).toBe('mfa_setup_required')
    const list = (await person.get('/admin/staff')).body.staff
    expect(list.map((one: any) => one.email)).toEqual(['admin@example.org', newPerson.email])
    // No password left to choose, so no new link.
    expect((await person.post(`/admin/staff/${added.body.staff.id}/send-link`)).status).toBe(409)
  })

  it('gives roles to someone who already has an account, and signs them out', async () => {
    const { person } = await admin()
    const member = await addAccount(api.db, { email: 'member@example.org', name: 'Sample Member' })
    const theirs = await signIn(api, member.email, member.password)
    const added = await person.post('/admin/staff', { ...newPerson, email: member.email })
    expect(added.body).toMatchObject({ isNew: false, staff: { id: member.id, name: 'Sample Member' } })
    expect((await theirs.person.get('/account')).status).not.toBe(200)
  })

  it('changes roles at once, and switches accounts off and on', async () => {
    const { person } = await admin()
    const editor = await signInStaff(api, 'editor@example.org', ['content_editor'])
    const path = `/admin/staff/${editor.id}`
    expect((await person.patch(path, { roles: ['auditor'] })).body.staff.roles).toEqual(['auditor'])
    expect((await editor.person.get('/admin/content')).status).toBe(401)
    expect(await person.patch(path, { roles: ['owner'] })).toMatchObject({ status: 422 })
    expect((await person.post(`${path}/deactivate`)).body.staff.active).toBe(false)
    expect((await signIn(api, editor.email, editor.password)).answer.status).toBe(401)
    await person.post(`${path}/activate`)
    expect((await signIn(api, editor.email, editor.password)).answer.status).toBe(200)
    const log = (await person.get('/admin/audit-log?action=staff.roles_changed')).body.entries
    expect(log[0]).toMatchObject({ actorName: 'admin', detail: { before: ['content_editor'], after: ['auditor'] } })
  })

  it('has someone set up their app again after a reset', async () => {
    const { person } = await admin()
    const editor = await signInStaff(api, 'editor@example.org', ['content_editor'])
    expect((await person.post(`/admin/staff/${editor.id}/reset-two-step`)).body.staff.twoStep).toBe(false)
    const { answer } = await signIn(api, editor.email, editor.password)
    expect(answer.body.status).toBe('mfa_setup_required')
  })

  it('never lets an administrator change their own account, or anyone else in', async () => {
    const me = await admin()
    expect((await me.person.patch(`/admin/staff/${me.id}`, { roles: ['auditor'] })).status).toBe(403)
    expect((await me.person.post(`/admin/staff/${me.id}/deactivate`)).status).toBe(403)
    expect((await me.person.post('/admin/staff', { ...newPerson, email: me.email })).status).toBe(403)
    const approver = await signInStaff(api, 'approver@example.org', ['approver'])
    expect((await approver.person.get('/admin/staff')).status).toBe(403)
    expect((await approver.person.post('/admin/staff', newPerson)).status).toBe(403)
    const member = await addAccount(api.db, { email: 'member@example.org' })
    // A member isn't staff: they are added, not changed.
    expect((await me.person.patch(`/admin/staff/${member.id}`, { roles: ['auditor'] })).status).toBe(404)
  })
})

describe('when nominations are open', () => {
  it('is set by an administrator or approver', async () => {
    const { person } = await admin()
    const opensAt = START.toISOString()
    const closesAt = new Date(START.getTime() + 86_400_000).toISOString()
    expect((await person.post('/admin/nominations/window', { opensAt, closesAt })).body).toEqual({ opensAt, closesAt, open: true })
    expect((await person.get('/nominations/window')).body.open).toBe(true)
    expect((await person.post('/admin/nominations/window', { opensAt: closesAt, closesAt: opensAt })).status).toBe(422)
    expect((await person.post('/admin/nominations/window', { opensAt, closesAt: null })).status).toBe(422)
    expect((await person.post('/admin/nominations/window', { opensAt: null, closesAt: null })).body.open).toBe(false)
    const officer = await signInStaff(api, 'officer@example.org', ['awards_officer'])
    expect((await officer.person.post('/admin/nominations/window', { opensAt, closesAt })).status).toBe(403)
  })
})
