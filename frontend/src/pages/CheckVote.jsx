import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import VoteRecord from '../components/VoteRecord'
import { votesLabel } from '../components/VoteTotals'
import {
  Button,
  ButtonLink,
  CallToAction,
  Card,
  Field,
  HelperText,
  InlineError,
  Input,
  Label,
  PageHeader,
  Section,
  StatusBanner,
  TextLink,
} from '../components/ui'
import { getAwardCategory2026 } from '@shared/awardCategories2026.js'
import { exampleElection, exampleVotes, formatVotingMoment } from '../data/exampleVotes'
import { getPaymentMethod } from '../data/votingRules'
import { formatCurrency, formatDate, formatTime } from '../lib/format'
import { findPracticeVote } from '../lib/practiceVotes'
import { readVoteCode } from '../lib/voting'

const exampleCounted = exampleVotes.find(vote => vote.status === 'counted')
const exampleNotCounted = exampleVotes.find(vote => vote.status === 'expired')

const problems = {
  empty: 'Type the reference code from your receipt.',
  malformed: `A reference code is TRY and then 8 letters and numbers, like ${exampleCounted.code}.`,
  mistyped: 'There’s a mistake in that code. Check each letter and number against your receipt.',
}

function lookUp(input) {
  const read = readVoteCode(input)
  if (read.status !== 'ok') return { kind: read.status }
  const practice = findPracticeVote(read.code)
  if (practice) return { kind: 'practice', vote: practice }
  const example = exampleVotes.find(vote => vote.code === read.code)
  if (example) return { kind: 'example', vote: example }
  return { kind: 'not-found', code: read.code }
}

function Result({ result, headingRef }) {
  const heading = text => (
    <h2 ref={headingRef} tabIndex={-1} className="section-title">
      {text}
    </h2>
  )

  if (result.kind === 'practice') {
    const { vote } = result
    const counted = vote.status === 'counted'
    return (
      <>
        {heading(counted ? 'These votes are counted' : 'These votes weren’t counted')}
        <p className="mt-2 text-ink-muted">This is a practice vote you made in this browser tab.</p>
        <VoteRecord
          className="mt-6"
          code={vote.code}
          status={vote.status}
          facts={[
            ['For', vote.nominee],
            ['Category', getAwardCategory2026(vote.category)?.title],
            ['Votes', votesLabel(vote.votes)],
            [
              counted ? 'Paid' : 'Amount',
              `${formatCurrency(vote.amount)}${counted ? '' : ', not charged'}`,
            ],
            ['Paid with', getPaymentMethod(vote.method)?.label],
            ['When', `${formatDate(vote.at)}, ${formatTime(vote.at)}`],
          ]}
        />
      </>
    )
  }

  if (result.kind === 'example') {
    const { vote } = result
    const counted = vote.status === 'counted'
    return (
      <>
        {heading(counted ? 'These votes are counted' : 'These votes weren’t counted')}
        <p className="mt-2 text-ink-muted">
          This is one of the made-up votes on the example results page.
        </p>
        <VoteRecord
          className="mt-6"
          code={vote.code}
          status={vote.status}
          facts={[
            ['For', vote.nominee],
            ['Category', exampleElection.category],
            ['Votes', votesLabel(vote.votes)],
            ['Amount', formatCurrency(vote.amount)],
            ['When', formatVotingMoment(vote)],
          ]}
        >
          <ul className="mt-5 list-disc space-y-2 pl-5 marker:text-accent-600">
            <li>It’s in the published list of every vote, with the same details.</li>
            {vote.whileHidden && <li>It came in while the live count was hidden.</li>}
          </ul>
          <p className="mt-3">
            <TextLink to="/awards/results">See the full list</TextLink>
          </p>
        </VoteRecord>
      </>
    )
  }

  if (result.kind === 'other-site') {
    return (
      <>
        {heading('That code isn’t from this website')}
        <p className="mt-3 max-w-xl text-lg">
          Votes in the 2026 awards were made on a different voting website, so we can’t check them
          here. If you have a question about one, please get in touch.
        </p>
        <ButtonLink to="/contact" variant="secondary" className="mt-5">
          Contact us
        </ButtonLink>
      </>
    )
  }

  return (
    <>
      {heading('We can’t find that code')}
      <p className="mt-3 max-w-xl text-lg">
        Nothing has the code <span className="font-mono font-bold">{result.code}</span>. Practice
        votes only stay in the browser tab they were made in, so a vote from another tab, or from a
        tab you’ve closed, won’t be here.
      </p>
      <ButtonLink to="/awards/vote" variant="secondary" className="mt-5">
        Make a practice vote
      </ButtonLink>
    </>
  )
}

export default function CheckVote() {
  const [params] = useSearchParams()
  const [code, setCode] = useState(() => params.get('code') ?? '')
  const [result, setResult] = useState(() =>
    params.get('code') ? lookUp(params.get('code')) : null,
  )
  const inputRef = useRef(null)
  const headingRef = useRef(null)
  const problem = result && problems[result.kind]

  function check(value) {
    const next = lookUp(value)
    setResult(next)
    if (problems[next.kind]) {
      inputRef.current?.focus()
    } else {
      requestAnimationFrame(() => headingRef.current?.focus())
    }
  }

  function submit(event) {
    event.preventDefault()
    check(code)
  }

  function tryExample(vote) {
    setCode(vote.code)
    check(vote.code)
  }

  return (
    <>
      <PageHeader
        title="Check a vote"
        intro="Type the reference code from your receipt. You’ll see whether the votes counted, and why if they didn’t."
        breadcrumbs={[{ label: 'Awards', to: '/awards' }, { label: 'Check a vote' }]}
      />
      <Section>
        <StatusBanner title="This only checks practice votes" className="mb-10">
          It finds practice votes made in this browser tab, and the made-up votes on the example
          results page. It can’t check votes from the 2026 awards.
        </StatusBanner>

        <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-14">
          <div>
            <Card as="form" onSubmit={submit} noValidate>
              <Field>
                <Label htmlFor="vote-code">Reference code</Label>
                <div className="flex flex-wrap gap-3">
                  <Input
                    ref={inputRef}
                    id="vote-code"
                    className="max-w-xs flex-1 font-mono uppercase"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    value={code}
                    invalid={Boolean(problem)}
                    aria-describedby={problem ? 'vote-code-hint vote-code-error' : 'vote-code-hint'}
                    onChange={event => {
                      setCode(event.target.value)
                      if (problem) setResult(null)
                    }}
                  />
                  <Button type="submit">Check</Button>
                </div>
                <HelperText id="vote-code-hint">
                  It looks like {exampleCounted.code}. Capital letters and dashes don’t matter.
                </HelperText>
                <InlineError id="vote-code-error">{problem}</InlineError>
              </Field>
            </Card>

            {result && !problem && (
              // Keyed by the code, so checking another one shows its answer arriving too.
              <div key={result.vote?.code ?? result.code} className="rise-in mt-10">
                <Result result={result} headingRef={headingRef} />
              </div>
            )}
          </div>

          <aside aria-labelledby="code-where-title">
            <h2 id="code-where-title" className="text-2xl">
              Where’s my code?
            </h2>
            <ul className="mt-5 divide-y divide-border border-y border-border">
              <li className="py-4">On the receipt you see straight after paying.</li>
              <li className="py-4">
                In the SMS or email we send, if you ask for one when you vote.
              </li>
              <li className="py-4">
                Lost it? Contact us with the day you paid and the amount, and we’ll find it.
              </li>
            </ul>
            <h3 className="mt-8 font-sans text-xl tracking-normal">Try an example</h3>
            <div className="mt-2 grid justify-items-start">
              <button
                type="button"
                className="text-link"
                onClick={() => tryExample(exampleCounted)}
              >
                A vote that counted
              </button>
              <button
                type="button"
                className="text-link"
                onClick={() => tryExample(exampleNotCounted)}
              >
                A vote that didn’t count
              </button>
            </div>
          </aside>
        </div>
      </Section>

      <CallToAction
        id="check-next-title"
        title="See every vote, and add them up yourself"
        copy="After the awards, the full list goes up with the results, without anyone’s name or number."
      >
        <ButtonLink to="/awards/results">See how results will look</ButtonLink>
        <ButtonLink to="/awards/rules" variant="secondary">
          Read the voting rules
        </ButtonLink>
      </CallToAction>
    </>
  )
}
