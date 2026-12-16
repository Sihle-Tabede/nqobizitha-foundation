/*
 * Paid voting worked out in one place: reference codes, prices, what counts, and the public list.
 *
 * The practice pages and the admin preview use this now. A real voting system has to do all of it
 * again on the server, because nothing that runs in a browser can be trusted to count votes.
 */

// Crockford's base 32 has no I, L, O or U, so a code read out over the phone isn't misheard.
export const CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
// Practice codes start with TRY, so nobody can mistake one for a real vote.
export const PRACTICE_PREFIX = 'TRY'
// Seven random characters, then one check character.
const BODY_LENGTH = 8
const LOOK_ALIKES = { O: '0', I: '1', L: '1' }

function secureRandom() {
  const values = new Uint32Array(1)
  globalThis.crypto.getRandomValues(values)
  return values[0] / 2 ** 32
}

/**
 * Luhn mod 32 check character. It catches any one wrong character and most swapped pairs, so the
 * checker can say "there's a mistake in that code" instead of "we can't find it".
 */
function checkCharacter(characters) {
  const base = CODE_ALPHABET.length
  let factor = 2
  let sum = 0
  for (let index = characters.length - 1; index >= 0; index -= 1) {
    const value = factor * CODE_ALPHABET.indexOf(characters[index])
    sum += Math.floor(value / base) + (value % base)
    factor = factor === 2 ? 1 : 2
  }
  return CODE_ALPHABET[(base - (sum % base)) % base]
}

function formatCode(prefix, body) {
  return `${prefix}-${body.slice(0, 4)}-${body.slice(4)}`
}

/** A new reference code such as TRY-7K3M-9QF2. Pass `random` only to get the same codes again. */
export function makeVoteCode({ prefix = PRACTICE_PREFIX, random = secureRandom } = {}) {
  let body = ''
  while (body.length < BODY_LENGTH - 1) {
    body += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)]
  }
  return formatCode(prefix, body + checkCharacter(body))
}

/**
 * Reads a code the way a person types it: any case, with or without dashes or spaces, and with
 * O, I or L in place of 0 or 1.
 * @returns {{status: 'empty'|'other-site'|'malformed'|'mistyped'|'ok', code?: string}}
 */
export function readVoteCode(input, prefix = PRACTICE_PREFIX) {
  const compact = String(input ?? '')
    .toUpperCase()
    .replace(/[\s._–—-]/g, '')
  if (!compact) return { status: 'empty' }
  // The 2026 awards used codes like VOTE-AB12CD, on a different voting website.
  if (compact.startsWith('VOTE')) return { status: 'other-site' }
  // Someone who leaves off the first letters still means the same code.
  const rest = compact.startsWith(prefix) ? compact.slice(prefix.length) : compact
  const body = [...rest].map(letter => LOOK_ALIKES[letter] ?? letter)
  if (body.length !== BODY_LENGTH || body.some(letter => !CODE_ALPHABET.includes(letter))) {
    return { status: 'malformed' }
  }
  if (checkCharacter(body.slice(0, -1)) !== body.at(-1)) return { status: 'mistyped' }
  return { status: 'ok', code: formatCode(prefix, body.join('')) }
}

/** What goes wrong with a typed number of votes, in words, or '' when it is fine. */
export function voteCountProblem(value, { minimumVotes, maximumVotes }) {
  const text = String(value ?? '').trim()
  if (!text) return `Enter a number from ${minimumVotes} to ${maximumVotes}.`
  if (!/^\d+$/.test(text)) return 'Use a whole number, with no spaces or commas.'
  const votes = Number(text)
  if (votes < minimumVotes) return `The smallest number is ${minimumVotes}.`
  if (votes > maximumVotes) return `The most you can buy in one payment is ${maximumVotes}.`
  return ''
}

/**
 * What happened to each payment. Only `counted` adds votes. Votes are never counted before the
 * payment provider confirms the money, so there is nothing to cancel later. The one exception,
 * a payment the bank reverses afterwards, is shown in the public list with its reason.
 */
export const voteStatuses = Object.freeze({
  counted: Object.freeze({
    label: 'Counted',
    tone: 'success',
    reason: '',
    csv: 'Counted',
  }),
  failed: Object.freeze({
    label: 'Not counted',
    tone: 'warning',
    reason: 'The payment didn’t go through, so nobody was charged.',
    csv: 'Not counted - payment failed',
  }),
  expired: Object.freeze({
    label: 'Not counted',
    tone: 'warning',
    reason: 'The payment wasn’t finished in time, so nobody was charged.',
    csv: 'Not counted - not paid in time',
  }),
  late: Object.freeze({
    label: 'Not counted',
    tone: 'warning',
    reason: 'The payment went through after voting closed, so the money was refunded.',
    csv: 'Not counted - paid after voting closed and refunded',
  }),
  reversed: Object.freeze({
    label: 'Removed',
    tone: 'danger',
    reason: 'The bank reversed this payment after it went through, so the votes came off.',
    csv: 'Removed - payment reversed by the bank',
  }),
})

/**
 * Adds up the counted votes for each nominee, and the payments that did not count, by reason.
 * @param {Array<{nominee: string, votes: number, amount: number, status: string}>} records
 * @param {string[]} nominees
 */
export function countVotes(records, nominees) {
  const totals = nominees.map(nominee => ({ nominee, votes: 0, payments: 0 }))
  const rows = new Map(totals.map(row => [row.nominee, row]))
  const notCounted = { failed: 0, expired: 0, late: 0, reversed: 0 }
  let votes = 0
  let amount = 0
  for (const record of records) {
    if (record.status === 'counted') {
      const row = rows.get(record.nominee)
      if (!row) continue
      row.votes += record.votes
      row.payments += 1
      votes += record.votes
      amount += record.amount
    } else if (record.status in notCounted) {
      notCounted[record.status] += 1
    }
  }
  return { totals, votes, amount, notCounted }
}

/** The nominees with the most votes: one, or more when there is a tie. */
export function leaders(totals) {
  const most = Math.max(0, ...totals.map(row => row.votes))
  return most === 0 ? [] : totals.filter(row => row.votes === most).map(row => row.nominee)
}

/** Whole-number percentages, as people expect to see them. */
export function shareOf(votes, total) {
  return total ? Math.round((votes / total) * 100) : 0
}

// counted_votes repeats `votes` for counted payments and is 0 for the rest, so adding up that one
// column for a nominee gives their total.
export const csvColumns = Object.freeze([
  'reference',
  'voting_day',
  'time_sast',
  'nominee',
  'votes',
  'amount_rand',
  'status',
  'counted_votes',
  'while_count_hidden',
])

function csvCell(value) {
  let text = String(value)
  // A cell that starts like a formula could run in a spreadsheet, so make it plain text.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/** The public list of every payment, one line each, with no name, phone number or email. */
export function votesToCsv(records) {
  const rows = records.map(record => [
    record.code,
    record.day,
    record.time,
    record.nominee,
    record.votes,
    record.amount,
    voteStatuses[record.status].csv,
    record.status === 'counted' ? record.votes : 0,
    record.whileHidden ? 'yes' : 'no',
  ])
  return `${[csvColumns, ...rows].map(row => row.map(csvCell).join(',')).join('\n')}\n`
}

/**
 * SHA-256 of the text, in the form `certutil -hashfile`, `shasum -a 256` and `sha256sum` print.
 * Resolves to null when the browser can't work it out (for example, an old browser).
 */
export async function fingerprintOf(text, subtle = globalThis.crypto?.subtle) {
  if (!subtle) return null
  try {
    const digest = await subtle.digest('SHA-256', new TextEncoder().encode(text))
    return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('')
  } catch {
    return null
  }
}
