import { useState } from 'react'
import VoteTotals from '../components/VoteTotals'
import {
  Badge,
  Button,
  ButtonLink,
  DetailList,
  FactList,
  Field,
  HelperText,
  InlineError,
  Input,
  Label,
  Textarea,
  TextLink,
} from '../components/ui'
import { uiStrings } from '../content/ui-strings'
import { awardCategories2026 } from '@shared/awardCategories2026.js'
import { exampleElection, exampleVotes } from '../data/exampleVotes'
import { votingRules } from '../data/votingRules'
import { formatCurrency, formatDate, formatNumber, formatTime } from '../lib/format'
import { readStorage, removeStorage, writeStorage } from '../lib/storage'
import { countVotes } from '../lib/voting'

const SETUP_KEY = 'nqobizitha.voting-setup.v1'
const LOG_KEY = 'nqobizitha.voting-log.v1'
// Dates saved by the earlier version of this screen. They are brought across once.
const OLD_DATES_KEY = 'nqobizitha-election-schedule-draft-v1'
const MOST_LOG_ENTRIES = 50
const SHORTEST_REASON = 15

const fields = [
  { key: 'nominationsOpen', label: 'Nominations open', type: 'date' },
  { key: 'nominationsClose', label: 'Nominations close', type: 'date' },
  { key: 'votingOpen', label: 'Voting opens', type: 'datetime-local' },
  {
    key: 'countsHidden',
    label: 'Live count hidden from (optional)',
    type: 'datetime-local',
    optional: true,
    hint: `The rules suggest ${votingRules.hiddenHours} hours before voting closes. Leave it empty to show the count until the end.`,
  },
  {
    key: 'votingClose',
    label: 'Voting closes',
    type: 'datetime-local',
    hint: `The rules suggest ${votingRules.closingTime}.`,
  },
  { key: 'pricePerVote', label: 'Price of one vote, in rand', type: 'number', min: 1, max: 100 },
  { key: 'minimumVotes', label: 'Fewest votes in one payment', type: 'number', min: 1, max: 100 },
]

const blank = {
  nominationsOpen: '',
  nominationsClose: '',
  votingOpen: '',
  countsHidden: '',
  votingClose: '',
  pricePerVote: String(votingRules.pricePerVote),
  minimumVotes: String(votingRules.minimumVotes),
}

const patterns = {
  date: /^\d{4}-\d{2}-\d{2}$/,
  'datetime-local': /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/,
  number: /^\d{1,3}$/,
}

// Dates without a time mean the whole day: from its start when something opens, to its end when
// something closes.
function momentOf(key, value) {
  if (key === 'nominationsOpen') return `${value}T00:00`
  if (key === 'nominationsClose') return `${value}T23:59`
  return value
}

/** The first thing wrong with the form, or null. `complete` also asks for every required field. */
function firstProblem(form, { complete = false } = {}) {
  let previous = ''
  for (const field of fields) {
    const value = form[field.key]
    if (!value) {
      if (complete && !field.optional) {
        return { key: field.key, message: 'Fill this in before you lock the rules.' }
      }
      continue
    }
    if (!patterns[field.type].test(value)) {
      return { key: field.key, message: 'This doesn’t look right. Please enter it again.' }
    }
    if (field.type === 'number') {
      const number = Number(value)
      if (number < field.min || number > field.max) {
        return {
          key: field.key,
          message: `Enter a whole number from ${field.min} to ${field.max}.`,
        }
      }
      continue
    }
    const moment = momentOf(field.key, value)
    if (previous && moment <= previous) {
      return { key: field.key, message: 'This needs to be later than the dates above it.' }
    }
    previous = moment
  }
  return null
}

function cleanForm(data) {
  const form = Object.fromEntries(
    fields.map(({ key, type }) => [
      key,
      typeof data?.[key] === 'string' && patterns[type].test(data[key]) ? data[key] : blank[key],
    ]),
  )
  return firstProblem(form) ? { ...blank } : form
}

function loadSetup() {
  const saved = readStorage(SETUP_KEY, {
    validate: value => value && typeof value === 'object' && !Array.isArray(value),
  }).value
  if (saved) {
    const form = cleanForm(saved.form)
    const lockedAt = typeof saved.lockedAt === 'string' ? saved.lockedAt : ''
    const locked =
      saved.locked === true &&
      !Number.isNaN(Date.parse(lockedAt)) &&
      !firstProblem(form, { complete: true })
    return { form, locked, lockedAt: locked ? lockedAt : '' }
  }
  const old = readStorage(OLD_DATES_KEY, {
    validate: value => value && typeof value === 'object' && !Array.isArray(value),
  }).value
  const dates = old ?? {}
  return {
    form: cleanForm({
      ...blank,
      nominationsOpen: dates.nominationsOpen,
      nominationsClose: dates.nominationsClose,
      votingOpen: dates.votingOpen && `${dates.votingOpen}T00:00`,
      votingClose: dates.votingClose && `${dates.votingClose}T23:59`,
    }),
    locked: false,
    lockedAt: '',
  }
}

function loadLog() {
  const entries = readStorage(LOG_KEY, { fallback: [], validate: Array.isArray }).value
  return entries
    .filter(
      entry =>
        entry &&
        typeof entry.text === 'string' &&
        typeof entry.at === 'string' &&
        !Number.isNaN(Date.parse(entry.at)) &&
        (entry.reason === undefined || typeof entry.reason === 'string'),
    )
    .slice(0, MOST_LOG_ENTRIES)
}

function when(iso) {
  return `${formatDate(iso)}, ${formatTime(iso)}`
}

const example = countVotes(exampleVotes, exampleElection.nominees)

const safeguards = [
  {
    title: 'Mark a payment as paid',
    copy: 'Only the payment provider can confirm a payment, so there are no slips to check and no votes waiting on someone’s inbox.',
  },
  {
    title: 'Add, change or remove a vote',
    copy: 'Votes only come from confirmed payments. A refund for a nominee who withdraws needs two people to approve it, and it shows in the public list.',
  },
  {
    title: 'Change the rules quietly',
    copy: 'Once the rules are locked, changing them needs a written reason. It goes in the change log and, when this is live, on the public rules page.',
  },
  {
    title: 'Change the list after voting closes',
    copy: 'The list’s fingerprint is published the moment voting closes. Any change after that would show.',
  },
]

/** @param {{onActivity?: (entry: {text: string, section: string, detail?: string}) => void}} props */
export default function AdminElections({ onActivity }) {
  const [setup, setSetup] = useState(loadSetup)
  const [log, setLog] = useState(loadLog)
  const [feedback, setFeedback] = useState('')
  const [problem, setProblem] = useState(null)
  const [unlocking, setUnlocking] = useState(false)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const { form, locked, lockedAt } = setup

  // The rules' own change log, which goes on the public rules page when this is live, and
  // the workspace's activity log.
  function record(text, extra = {}) {
    const entry = { at: new Date().toISOString(), text, ...extra }
    const next = [entry, ...log].slice(0, MOST_LOG_ENTRIES)
    setLog(next)
    writeStorage(LOG_KEY, next)
    onActivity?.({ text, section: 'elections', detail: extra.reason })
  }

  function store(next, message, logText, extra) {
    const result = writeStorage(SETUP_KEY, next)
    if (!result.ok) {
      setProblem({ key: null, message: uiStrings.storage.electionSaveFailed })
      setFeedback('')
      return false
    }
    removeStorage(OLD_DATES_KEY)
    setSetup(next)
    setProblem(null)
    setFeedback(message)
    record(logText, extra)
    return true
  }

  function change(key, value) {
    setSetup(previous => ({ ...previous, form: { ...previous.form, [key]: value } }))
    setProblem(null)
    setFeedback('')
  }

  function showProblem(found) {
    setProblem(found)
    setFeedback('')
    document.getElementById(`voting-${found.key}`)?.focus()
  }

  function save(event) {
    event.preventDefault()
    const found = firstProblem(form)
    if (found) return showProblem(found)
    store(
      { form, locked: false, lockedAt: '' },
      'Saved in this browser. Nothing has been announced.',
      'Saved the rules and dates',
    )
  }

  function lock() {
    const found = firstProblem(form, { complete: true })
    if (found) return showProblem(found)
    const now = new Date().toISOString()
    store(
      { form, locked: true, lockedAt: now },
      'Locked. When this is live, the rules go up for everyone to see, and changing them needs a reason.',
      'Locked the rules',
    )
  }

  function unlock(event) {
    event.preventDefault()
    if (reason.trim().length < SHORTEST_REASON) {
      setReasonError('Say why, in a sentence. Voters will read this.')
      document.getElementById('voting-unlock-reason')?.focus()
      return
    }
    const saved = store(
      { form, locked: false, lockedAt: '' },
      'Unlocked. The reason is in the change log.',
      'Unlocked the rules',
      { reason: reason.trim() },
    )
    if (saved) {
      setUnlocking(false)
      setReason('')
      setReasonError('')
    }
  }

  function clear() {
    const result = removeStorage(SETUP_KEY)
    if (!result.ok) {
      setProblem({ key: null, message: uiStrings.storage.unavailable })
      return
    }
    setSetup({ form: { ...blank }, locked: false, lockedAt: '' })
    setProblem(null)
    setFeedback('Rules and dates cleared from this browser.')
    record('Cleared the rules and dates')
  }

  return (
    <div className="grid gap-14">
      <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-5">
        <p className="max-w-2xl text-lg">
          Set the rules and dates for paid voting, and see how the count is checked. Nothing here is
          announced, and nobody can vote yet.
        </p>
        <ButtonLink to="/awards/vote" variant="secondary">
          See the practice vote
        </ButtonLink>
      </div>

      <section aria-labelledby="voting-status-title" className="max-w-3xl">
        <h2 id="voting-status-title" className="text-3xl">
          Where things stand
        </h2>
        <FactList
          className="mt-5"
          facts={[
            ['Award categories for 2026', awardCategories2026.length],
            ['Voting rules', locked ? `Locked on ${when(lockedAt)}` : 'A draft, not locked'],
            ['Approved nominees', 'Not set up yet'],
            ['Payment provider', 'Not set up yet'],
          ]}
        />
      </section>

      <div className="grid gap-14 lg:grid-cols-2">
        <section aria-labelledby="voting-rules-title">
          <h2 id="voting-rules-title" className="text-3xl">
            Rules and dates
          </h2>
          <p className="mt-3 text-ink-muted">
            Lock them before voting opens. After that, a change needs a reason that everyone can
            read. They are saved in this browser only.
          </p>
          {locked && (
            <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
              <Badge tone="success">Locked</Badge>
              <span>Since {when(lockedAt)}</span>
            </p>
          )}
          <form onSubmit={save} noValidate className="mt-6 grid gap-5">
            {fields.map(field => {
              const isWrong = problem?.key === field.key
              const describedBy = [
                field.hint && `voting-${field.key}-hint`,
                isWrong && 'voting-rules-error',
              ]
                .filter(Boolean)
                .join(' ')
              return (
                <Field key={field.key}>
                  <Label htmlFor={`voting-${field.key}`}>{field.label}</Label>
                  <Input
                    id={`voting-${field.key}`}
                    type={field.type === 'number' ? 'text' : field.type}
                    inputMode={field.type === 'number' ? 'numeric' : undefined}
                    className={field.type === 'number' ? 'max-w-40' : ''}
                    value={form[field.key]}
                    disabled={locked}
                    invalid={isWrong}
                    aria-describedby={describedBy || undefined}
                    onChange={event => change(field.key, event.target.value)}
                  />
                  {field.hint && (
                    <HelperText id={`voting-${field.key}-hint`}>{field.hint}</HelperText>
                  )}
                  {isWrong && <InlineError id="voting-rules-error">{problem.message}</InlineError>}
                </Field>
              )
            })}
            {problem && !problem.key && <InlineError>{problem.message}</InlineError>}
            <p role="status" className="font-bold text-success">
              {feedback}
            </p>
            {!locked && (
              <div className="flex flex-wrap gap-3">
                <Button type="submit">Save</Button>
                <Button variant="secondary" onClick={lock}>
                  Lock the rules
                </Button>
                <Button variant="secondary" onClick={clear}>
                  Clear
                </Button>
              </div>
            )}
          </form>

          {locked && !unlocking && (
            <Button
              variant="secondary"
              className="mt-5"
              onClick={() => {
                setUnlocking(true)
                setFeedback('')
              }}
            >
              Change the locked rules
            </Button>
          )}
          {locked && unlocking && (
            <form onSubmit={unlock} noValidate className="mt-6 grid gap-5">
              <Field>
                <Label htmlFor="voting-unlock-reason">Why do they need to change?</Label>
                <Textarea
                  id="voting-unlock-reason"
                  value={reason}
                  invalid={Boolean(reasonError)}
                  aria-describedby={
                    reasonError ? 'voting-unlock-hint voting-unlock-error' : 'voting-unlock-hint'
                  }
                  onChange={event => {
                    setReason(event.target.value)
                    setReasonError('')
                  }}
                />
                <HelperText id="voting-unlock-hint">
                  This goes in the change log, and on the public rules page when this is live.
                </HelperText>
                <InlineError id="voting-unlock-error">{reasonError}</InlineError>
              </Field>
              <div className="flex flex-wrap gap-3">
                <Button type="submit">Unlock and record why</Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setUnlocking(false)
                    setReasonError('')
                  }}
                >
                  Keep them locked
                </Button>
              </div>
            </form>
          )}
        </section>

        <section aria-labelledby="voting-log-title">
          <h2 id="voting-log-title" className="text-3xl">
            Change log
          </h2>
          <p className="mt-3 text-ink-muted">
            Every change to the rules, newest first. Nobody can edit or delete an entry. When this
            is live, each one also says who made it.
          </p>
          {log.length > 0 ? (
            <ol className="mt-5 divide-y divide-border border-y border-border">
              {log.map((entry, index) => (
                <li key={`${entry.at}-${index}`} className="py-3">
                  <p className="font-bold">{entry.text}</p>
                  <p className="text-sm text-ink-muted">{when(entry.at)}</p>
                  {entry.reason && <p className="mt-1">Reason: {entry.reason}</p>}
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-5 rounded-card bg-surface-muted p-5">
              Nothing yet. Saving, locking or changing the rules adds a line here.
            </p>
          )}
        </section>
      </div>

      <section aria-labelledby="voting-count-title">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h2 id="voting-count-title" className="text-3xl">
            The live count
          </h2>
          <Badge tone="preview">Example figures</Badge>
        </div>
        <p className="mt-3 max-w-2xl text-ink-muted">
          What you’ll see while voting is open, using the made-up example from the results page. The
          money the payment provider reports must always match the votes counted.
        </p>
        <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-14">
          <VoteTotals totals={example.totals} />
          <FactList
            facts={[
              ['Votes counted', formatNumber(example.votes)],
              ['Votes times the price', formatCurrency(example.votes * votingRules.pricePerVote)],
              ['Money the payment provider reports', formatCurrency(example.amount)],
              [
                'Do they match?',
                example.amount === example.votes * votingRules.pricePerVote
                  ? 'Yes'
                  : 'No. Stop and check before anything is published.',
              ],
            ]}
          />
        </div>
        <p className="mt-6">
          <TextLink to="/awards/results">See the example results page</TextLink>
        </p>
      </section>

      <section aria-labelledby="voting-cannot-title">
        <h2 id="voting-cannot-title" className="text-3xl">
          What nobody can do, including us
        </h2>
        <p className="mt-3 max-w-2xl text-ink-muted">
          These are what make the count trustworthy. A real voting system must enforce them on its
          server, not on this screen.
        </p>
        <DetailList className="mt-6" items={safeguards} />
      </section>
    </div>
  )
}
