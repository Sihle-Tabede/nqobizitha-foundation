/*
 * A made-up vote, so the results page and the admin preview can show what we will publish.
 * Nothing here is real: not the category, the nominees, the votes or the times. The list is
 * worked out from a fixed starting number, so it is the same on every visit and its fingerprint
 * never changes. Times are counted in voting days (day 1 is the day voting opens), not dates.
 */
import { makeVoteCode } from '../lib/voting'
import { votingRules } from './votingRules'

const nominees = Object.freeze(['Example nominee 1', 'Example nominee 2', 'Example nominee 3'])
const DAY = 24 * 60
// Chosen for a clear but close race, with votes for everyone while the count was hidden.
const SEED = 50

function minuteOf({ day, time }) {
  const [hours, minutes] = time.split(':').map(Number)
  return (day - 1) * DAY + hours * 60 + minutes
}

function momentAt(minute) {
  const inDay = minute % DAY
  const pad = number => String(number).padStart(2, '0')
  return {
    day: Math.floor(minute / DAY) + 1,
    time: `${pad(Math.floor(inDay / 60))}:${pad(inDay % 60)}`,
  }
}

const opens = { day: 1, time: '08:00' }
const closes = { day: 38, time: votingRules.closingTime }
const hidden = momentAt(minuteOf(closes) - votingRules.hiddenHours * 60)

export const exampleElection = Object.freeze({
  category: 'Example category',
  nominees,
  opens: Object.freeze(opens),
  hidden: Object.freeze(hidden),
  closes: Object.freeze(closes),
  checkedDay: 40,
  awardsNightDay: 54,
  publishedDay: 55,
  queriesCloseDay: 55 + votingRules.queryDays,
  /*
   * Published the moment voting closed, before anyone knew who had won. The list on the results
   * page must still give this fingerprint. If the example list or the rules change, the voting
   * test fails and prints the new one to put here.
   */
  publishedFingerprint: '662659321b29bc47bc32eaa24ffd996efb26667c426a065cc2ed25545878e3b6',
})

// mulberry32: small, quick, and the same numbers every time for the same seed.
function seededRandom(seed) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let value = Math.imul(state ^ (state >>> 15), 1 | state)
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
    return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32
  }
}

function pick(random, weighted) {
  const total = weighted.reduce((sum, [, weight]) => sum + weight, 0)
  let roll = random() * total
  for (const [value, weight] of weighted) {
    roll -= weight
    if (roll < 0) return value
  }
  return weighted.at(-1)[0]
}

function makeExampleVotes() {
  const random = seededRandom(SEED)
  const start = minuteOf(opens)
  const end = minuteOf(closes)
  const hideFrom = minuteOf(hidden)
  const payments = []

  for (let index = 0; index < 84; index += 1) {
    // More people vote as the closing day gets nearer.
    const minute = start + Math.floor(random() ** 0.7 * (end - start))
    const nominee = pick(random, [
      [nominees[0], 40],
      [nominees[1], 38],
      [nominees[2], 22],
    ])
    const votes = pick(random, [
      [5, 28],
      [10, 34],
      [25, 20],
      [50, 12],
      [15, 3],
      [100, 3],
    ])
    const roll = random()
    const status = roll < 0.07 ? 'failed' : roll < 0.12 ? 'expired' : 'counted'
    payments.push({ code: makeVoteCode({ random }), minute, nominee, votes, status })
  }
  // One payment that went through four minutes after voting closed, so it was refunded.
  payments.push({
    code: makeVoteCode({ random }),
    minute: end + 4,
    nominee: nominees[1],
    votes: 10,
    status: 'late',
  })
  payments.sort((a, b) => a.minute - b.minute)
  // One counted payment that the bank reversed later, so its votes came off.
  const reversed = payments.find(
    payment => payment.status === 'counted' && payment.minute > start + 10 * DAY,
  )
  reversed.status = 'reversed'

  return payments.map(({ minute, ...payment }) =>
    Object.freeze({
      ...payment,
      ...momentAt(minute),
      amount: payment.votes * votingRules.pricePerVote,
      whileHidden: minute >= hideFrom && minute < end,
    }),
  )
}

export const exampleVotes = Object.freeze(makeExampleVotes())

/** "Day 12, 14:05" */
export function formatVotingMoment({ day, time }) {
  return `Day ${day}, ${time}`
}
