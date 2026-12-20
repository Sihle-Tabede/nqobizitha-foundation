/*
 * The admin's calls to the API (docs/api-contract.md, sections 7 and 11), and what to say when
 * one goes wrong. The server checks every answer and every role again.
 */
import { checkRecord, cleanRecord, contentRules } from '@shared/contentRules.js'
import { problemMessage } from '../../lib/accounts'
import { api } from '../../lib/api'
import { modules, typeProblems } from '../adminData'

const at = (...parts) => parts.map(encodeURIComponent).join('/')
const post = (path, body = {}) => api(path, { method: 'POST', body })

export const getContent = () => api('/admin/content')
export const createDraft = (module, data, id) => post(`/admin/content/${at(module)}`, { id, data })
export const changeDraft = ({ module, id, version }, data) =>
  api(`/admin/content/${at(module, id)}`, { method: 'PATCH', body: { version, data } })
export const deleteDraft = ({ module, id }) =>
  api(`/admin/content/${at(module, id)}`, { method: 'DELETE' })
/** `step` is submit, approve, send-back or restore. */
export const moveRecord = ({ module, id, version }, step, more) =>
  post(`/admin/content/${at(module, id)}/${step}`, { version, ...more })
export const withdraw = (module, id, reason, title) =>
  post(`/admin/content/${at(module, id)}/withdraw`, { reason, title })
export const uploadPhoto = data => post('/admin/media', { data, consent: true })

export const getNominations = () => api('/admin/nominations')
export const decideNomination = (id, decision, reason) =>
  post(`/admin/nominations/${at(id)}/decision`, { decision, reason })
export const setNominationWindow = (opensAt, closesAt) =>
  post('/admin/nominations/window', { opensAt, closesAt })

export const getStaff = () => api('/admin/staff')
export const addStaff = person => post('/admin/staff', person)
export const changeRoles = (id, roles) =>
  api(`/admin/staff/${at(id)}`, { method: 'PATCH', body: { roles } })
/** `step` is reset-two-step, deactivate, activate or send-link. */
export const moveStaff = (id, step) => post(`/admin/staff/${at(id)}/${step}`)

export const getAuditLog = () => api('/admin/audit-log')

/** What to say when a request fails. */
export function whatWentWrong(error) {
  switch (error?.code) {
    case 'needs_someone_else':
      return 'You worked on this draft, so someone else has to approve it.'
    case 'account_not_ready':
      return 'There is an account with that email address, but it isn’t confirmed yet or it is switched off.'
    case 'conflict':
      return 'Someone changed this while you were looking at it. We’ve fetched the newest version.'
    case 'not_found':
      return 'This isn’t there any more. We’ve fetched the newest list.'
    case 'validation_failed':
      return 'One of the answers needs fixing. Open it, check each answer and save it again.'
    case 'network':
    case 'timeout':
      return 'We can’t reach the server. Check your connection and try again.'
    default:
      return problemMessage(error)
  }
}

const fieldsOf = moduleId => modules[moduleId].fields.filter(field => !field.preview)

/** The questions the editor asks for this section. */
export const liveFields = fieldsOf

function messageFor(moduleId, key, code) {
  if (code === 'missing') return 'Please fill this in.'
  if (code === 'too_long')
    return `Use ${contentRules[moduleId][key].maxLength} characters or fewer.`
  return typeProblems[contentRules[moduleId][key]?.type] ?? 'Check this answer.'
}

const toMessages = (moduleId, codes) =>
  Object.fromEntries(
    Object.entries(codes).map(([key, code]) => [key, messageFor(moduleId, key, code)]),
  )

/** What needs fixing before a draft is sent, by field: the same rules as the server's. */
export const draftProblems = (moduleId, values) =>
  toMessages(moduleId, checkRecord(moduleId, cleanRecord(moduleId, values)))

/** The server's own field problems, as messages. */
export const serverProblems = (moduleId, error) => toMessages(moduleId, error?.fields ?? {})

export const toData = cleanRecord
