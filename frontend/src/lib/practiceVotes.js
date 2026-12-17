/*
 * Practice votes are kept in this browser tab only (sessionStorage), so the vote checker can find
 * the one you just made. They hold no name, phone number or email, and they are gone when the tab
 * closes. Anything that doesn't look exactly like a practice vote is ignored.
 */
import { awardCategories2026 } from '@shared/awardCategories2026.js'
import { exampleElection } from '../data/exampleVotes'
import { getPaymentMethod, votingRules } from '../data/votingRules'
import { readStorage, writeStorage } from './storage'
import { readVoteCode } from './voting'

export const PRACTICE_VOTES_KEY = 'nqobizitha.practice-votes.v1'
const MOST_KEPT = 20

/** The same made-up names as the example results, so nobody mistakes them for real nominees. */
export const practiceNominees = exampleElection.nominees

function isPracticeVote(value) {
  return (
    Boolean(value) &&
    typeof value === 'object' &&
    typeof value.code === 'string' &&
    readVoteCode(value.code).code === value.code &&
    awardCategories2026.some(category => category.number === value.category) &&
    practiceNominees.includes(value.nominee) &&
    Number.isInteger(value.votes) &&
    value.votes >= votingRules.minimumVotes &&
    value.votes <= votingRules.maximumVotes &&
    value.amount === value.votes * votingRules.pricePerVote &&
    (value.status === 'counted' || value.status === 'failed') &&
    Boolean(getPaymentMethod(value.method)) &&
    typeof value.at === 'string' &&
    !Number.isNaN(Date.parse(value.at))
  )
}

export function loadPracticeVotes(storage) {
  const { value } = readStorage(PRACTICE_VOTES_KEY, {
    area: 'session',
    fallback: [],
    validate: Array.isArray,
    storage,
  })
  return value.filter(isPracticeVote).slice(-MOST_KEPT)
}

export function savePracticeVote(vote, storage) {
  const votes = [...loadPracticeVotes(storage), vote].slice(-MOST_KEPT)
  return writeStorage(PRACTICE_VOTES_KEY, votes, { area: 'session', storage })
}

export function findPracticeVote(code, storage) {
  return loadPracticeVotes(storage).find(vote => vote.code === code) ?? null
}
