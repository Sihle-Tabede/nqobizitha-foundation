/**
 * The admin preview's activity log: everything done in the workspace, newest first,
 * from opening it to saving a draft, locking the voting rules or signing out.
 *
 * It is kept in this browser's storage like the drafts, so anyone using the browser
 * could change or clear it. It shows what a real record of who did what will look
 * like; that record has to live on a server (see docs/backend-security-plan.md).
 * Never put personal details in an entry.
 */
import { readStorage, writeStorage } from './storage'

export const ACTIVITY_KEY = 'nqobizitha.admin.activity.v1'
const MOST_ENTRIES = 200

const isText = value => value === undefined || typeof value === 'string'

function isEntry(entry) {
  return (
    Boolean(entry) &&
    typeof entry === 'object' &&
    typeof entry.at === 'string' &&
    !Number.isNaN(Date.parse(entry.at)) &&
    typeof entry.text === 'string' &&
    isText(entry.section) &&
    isText(entry.detail)
  )
}

/** The log as stored, newest first, with anything malformed left out. */
export function readActivity() {
  const { value } = readStorage(ACTIVITY_KEY, { fallback: [], validate: Array.isArray })
  return value
    .filter(isEntry)
    .slice(0, MOST_ENTRIES)
    .map(({ at, text, section, detail }) => ({
      at: at.slice(0, 40),
      text: text.slice(0, 120),
      ...(section && { section: section.slice(0, 40) }),
      ...(detail && { detail: detail.slice(0, 300) }),
    }))
}

/**
 * Adds an entry and returns the whole log. `text` says what was done ("Saved a draft"),
 * `section` which part of the workspace (a key such as "events"), `detail` which thing.
 */
export function recordActivity({ text, section, detail }) {
  const entry = {
    at: new Date().toISOString(),
    text,
    ...(section && { section }),
    ...(detail && { detail }),
  }
  const next = [entry, ...readActivity()].slice(0, MOST_ENTRIES)
  writeStorage(ACTIVITY_KEY, next, { maxLength: 120000 })
  return next
}
