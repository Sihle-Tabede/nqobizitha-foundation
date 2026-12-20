/*
 * Puts the website's built-in text and what the API keeps side by side: one list per section,
 * each item with what the website shows now (`live`) and the draft, if there is one.
 */
import { contentRules, SINGLE_RECORDS } from '@shared/contentRules.js'
import { initialContent } from '../adminData'

export const isPublished = moduleId => moduleId in contentRules
export const isSingle = moduleId => moduleId in SINGLE_RECORDS

/** Every item in a section, built-in ones first, in the order the website shows them. */
export function itemsOf(moduleId, records) {
  const mine = new Map(
    records.filter(record => record.module === moduleId).map(record => [record.id, record]),
  )
  const builtIn = initialContent[moduleId].map(({ id, ...values }) => {
    const record = mine.get(id) ?? null
    mine.delete(id)
    return toItem(moduleId, id, record, values)
  })
  return [
    ...builtIn,
    ...[...mine.values()].map(record => toItem(moduleId, record.id, record, null)),
  ]
}

function toItem(moduleId, id, record, builtIn) {
  const onWebsite = record?.published ?? builtIn
  return {
    moduleId,
    id,
    record,
    live: record?.hidden ? null : onWebsite,
    hidden: Boolean(record?.hidden),
    // What the editor opens with, and what the list shows.
    values: { ...(record?.draft ?? onWebsite) },
  }
}

/** Where an item is, in words and the colour of its label. */
export function stateOf({ record, live, hidden }) {
  const states = []
  if (hidden) states.push({ label: 'Taken down', tone: 'danger' })
  else if (live) states.push({ label: 'On the website', tone: 'success' })
  if (record?.draftStatus === 'submitted') {
    states.push({ label: 'Waiting for approval', tone: 'warning' })
  } else if (record?.draft) states.push({ label: live ? 'Draft change' : 'Draft', tone: 'preview' })
  return states
}
