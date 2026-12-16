import { webcrypto } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { exampleElection, exampleVotes } from '../data/exampleVotes'
import { votingRules } from '../data/votingRules'
import {
  CODE_ALPHABET,
  countVotes,
  csvColumns,
  fingerprintOf,
  leaders,
  makeVoteCode,
  readVoteCode,
  voteCountProblem,
  votesToCsv,
} from '../lib/voting'

function seeded(seed) {
  let state = seed
  return () => {
    state = (state * 1103515245 + 12345) % 2 ** 31
    return state / 2 ** 31
  }
}

const CODE = /^TRY-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/

describe('reference codes', () => {
  it('look like TRY-XXXX-XXXX and always pass their own check', () => {
    for (let index = 0; index < 300; index += 1) {
      const code = makeVoteCode()
      expect(code).toMatch(CODE)
      expect(readVoteCode(code)).toEqual({ status: 'ok', code })
    }
  })

  it('come out the same for the same random numbers', () => {
    expect(makeVoteCode({ random: seeded(7) })).toBe(makeVoteCode({ random: seeded(7) }))
  })

  it('are read the way people type them', () => {
    const code = makeVoteCode({ random: seeded(3) })
    const body = code.slice(4).replace('-', '')
    expect(readVoteCode(code.toLowerCase()).code).toBe(code)
    expect(readVoteCode(` ${body.slice(0, 4)} ${body.slice(4)} `).code).toBe(code)
    expect(readVoteCode(`try${body}`).code).toBe(code)
  })

  it('treat O, I and L as 0 and 1, which look the same', () => {
    const code = makeVoteCode({ random: () => 0 })
    expect(code.startsWith('TRY-0000-000')).toBe(true)
    expect(readVoteCode(code.replaceAll('0', 'O')).code).toBe(code)
  })

  it('catch any one wrong character', () => {
    const code = makeVoteCode({ random: seeded(11) })
    const body = code.slice(4).replace('-', '')
    for (let position = 0; position < body.length; position += 1) {
      for (const letter of CODE_ALPHABET) {
        if (letter === body[position]) continue
        const wrong = body.slice(0, position) + letter + body.slice(position + 1)
        expect(readVoteCode(`TRY${wrong}`).status).toBe('mistyped')
      }
    }
  })

  it('send codes from the 2026 voting website elsewhere, and reject other text', () => {
    expect(readVoteCode('VOTE-AB12CD').status).toBe('other-site')
    expect(readVoteCode('').status).toBe('empty')
    expect(readVoteCode('hello').status).toBe('malformed')
    expect(readVoteCode('TRY-1234').status).toBe('malformed')
    expect(readVoteCode('TRY-UUUU-UUUU').status).toBe('malformed')
  })
})

describe('number of votes', () => {
  it('explains what is wrong in plain words', () => {
    expect(voteCountProblem('', votingRules)).toBe('Enter a number from 5 to 500.')
    expect(voteCountProblem('4', votingRules)).toBe('The smallest number is 5.')
    expect(voteCountProblem('501', votingRules)).toBe('The most you can buy in one payment is 500.')
    expect(voteCountProblem('10.5', votingRules)).toMatch(/whole number/)
    expect(voteCountProblem('1,000', votingRules)).toMatch(/whole number/)
    expect(voteCountProblem(' 25 ', votingRules)).toBe('')
  })
})

describe('counting', () => {
  const nominees = ['A', 'B']
  const records = [
    { nominee: 'A', votes: 10, amount: 20, status: 'counted' },
    { nominee: 'B', votes: 25, amount: 50, status: 'counted' },
    { nominee: 'A', votes: 50, amount: 100, status: 'failed' },
    { nominee: 'B', votes: 5, amount: 10, status: 'expired' },
    { nominee: 'A', votes: 5, amount: 10, status: 'late' },
    { nominee: 'B', votes: 10, amount: 20, status: 'reversed' },
    { nominee: 'Nobody', votes: 99, amount: 198, status: 'counted' },
  ]

  it('only counts confirmed payments, and keeps the rest by reason', () => {
    const result = countVotes(records, nominees)
    expect(result.totals).toEqual([
      { nominee: 'A', votes: 10, payments: 1 },
      { nominee: 'B', votes: 25, payments: 1 },
    ])
    expect(result.votes).toBe(35)
    expect(result.amount).toBe(70)
    expect(result.notCounted).toEqual({ failed: 1, expired: 1, late: 1, reversed: 1 })
  })

  it('names everyone who shares the most votes', () => {
    expect(
      leaders([
        { nominee: 'A', votes: 5 },
        { nominee: 'B', votes: 5 },
      ]),
    ).toEqual(['A', 'B'])
    expect(leaders([{ nominee: 'A', votes: 0 }])).toEqual([])
  })
})

describe('the public list', () => {
  it('has one line per payment, safe for spreadsheets, and no personal details', () => {
    const csv = votesToCsv([
      {
        code: 'TRY-0000-0000',
        day: 1,
        time: '08:00',
        nominee: '=HYPERLINK("x")',
        votes: 5,
        amount: 10,
        status: 'failed',
        whileHidden: true,
      },
    ])
    const [header, row, end] = csv.split('\n')
    expect(header).toBe(csvColumns.join(','))
    expect(row).toBe(
      'TRY-0000-0000,1,08:00,"\'=HYPERLINK(""x"")",5,10,Not counted - payment failed,0,yes',
    )
    expect(end).toBe('')
    expect(header).not.toMatch(/name|phone|email/i)
  })

  it('gives the standard SHA-256 fingerprint', async () => {
    expect(await fingerprintOf('abc', webcrypto.subtle)).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
    expect(await fingerprintOf('abc', null)).toBeNull()
  })
})

describe('the example vote', () => {
  it('still matches the fingerprint published for it', async () => {
    const fingerprint = await fingerprintOf(votesToCsv(exampleVotes), webcrypto.subtle)
    expect(
      fingerprint,
      `The example list changed. If that was on purpose, set publishedFingerprint in src/data/exampleVotes.js to ${fingerprint}`,
    ).toBe(exampleElection.publishedFingerprint)
  })

  it('adds up, row by row, to the totals', () => {
    const { totals, votes, amount } = countVotes(exampleVotes, exampleElection.nominees)
    const counted = exampleVotes.filter(vote => vote.status === 'counted')
    expect(votes).toBe(counted.reduce((sum, vote) => sum + vote.votes, 0))
    expect(amount).toBe(votes * votingRules.pricePerVote)
    expect(totals.reduce((sum, row) => sum + row.votes, 0)).toBe(votes)
  })

  it('has valid, unique codes and marks only votes made while the count was hidden', () => {
    const codes = new Set(exampleVotes.map(vote => vote.code))
    expect(codes.size).toBe(exampleVotes.length)
    for (const vote of exampleVotes) expect(readVoteCode(vote.code).status).toBe('ok')

    const minute = ({ day, time }) =>
      day * 1440 + Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
    const from = minute(exampleElection.hidden)
    const to = minute(exampleElection.closes)
    for (const vote of exampleVotes) {
      expect(vote.whileHidden).toBe(minute(vote) >= from && minute(vote) < to)
    }
    expect(exampleVotes.filter(vote => vote.status === 'late')).toHaveLength(1)
    expect(exampleVotes.filter(vote => vote.status === 'reversed')).toHaveLength(1)
  })
})
