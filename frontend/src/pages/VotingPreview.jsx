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
  Radio,
  Section,
  Select,
  StatusBanner,
  TextLink,
} from '../components/ui'
import { awardCategories2026, getAwardCategory2026 } from '@shared/awardCategories2026.js'
import { getPaymentMethod, paymentMethods, votingRules } from '../data/votingRules'
import { formatCurrency, formatDate, formatTime } from '../lib/format'
import { practiceNominees, savePracticeVote } from '../lib/practiceVotes'
import { makeVoteCode, voteCountProblem } from '../lib/voting'

// Practice vote. The nominees are made up, no money moves, and the vote stays in this tab.
const stageNumbers = { choose: 1, votes: 2, pay: 3, done: 4, failed: 4 }
const OTHER = 'other'

const goodToKnow = [
  'Your votes count the moment your payment goes through. Nothing is counted first and taken away later.',
  `A vote costs ${formatCurrency(votingRules.pricePerVote)}. You can buy from ${votingRules.minimumVotes} to ${votingRules.maximumVotes} in one payment.`,
  'Keep your reference code. You can check your vote with it, and find it in the full list when the results go up.',
]

export default function VotingPreview() {
  const [params] = useSearchParams()
  const [category, setCategory] = useState(
    () => getAwardCategory2026(params.get('category')) ?? awardCategories2026[0],
  )
  const [nominee, setNominee] = useState(null)
  const [nomineeError, setNomineeError] = useState('')
  const [bundle, setBundle] = useState(String(votingRules.bundles[0]))
  const [otherVotes, setOtherVotes] = useState('')
  const [votesError, setVotesError] = useState('')
  const [method, setMethod] = useState(paymentMethods[0].id)
  const [stage, setStage] = useState('choose')
  const [vote, setVote] = useState(null)
  const [copied, setCopied] = useState(null)
  const headingRef = useRef(null)

  const votes = bundle === OTHER ? Number(otherVotes) : Number(bundle)
  const votesReady = bundle !== OTHER || !voteCountProblem(otherVotes, votingRules)
  const amount = votes * votingRules.pricePerVote

  function goTo(next) {
    setStage(next)
    setCopied(null)
    requestAnimationFrame(() => headingRef.current?.focus())
  }

  function changeCategory(value) {
    setCategory(getAwardCategory2026(value))
    setNominee(null)
  }

  function chooseNominee(name) {
    setNominee(name)
    setNomineeError('')
  }

  function confirmNominee() {
    if (nominee) return goTo('votes')
    setNomineeError('Choose who you are voting for.')
    document.getElementById('practice-nominee-0')?.focus()
  }

  function confirmVotes() {
    const problem = bundle === OTHER ? voteCountProblem(otherVotes, votingRules) : ''
    if (!problem) return goTo('pay')
    setVotesError(problem)
    document.getElementById('practice-vote-count')?.focus()
  }

  function pay(status) {
    const record = {
      code: makeVoteCode(),
      category: category.number,
      nominee,
      votes,
      amount,
      method,
      status,
      at: new Date().toISOString(),
    }
    // If the browser won't keep it, the receipt still shows. Only the checker can't find it.
    savePracticeVote(record)
    setVote(record)
    goTo(status === 'counted' ? 'done' : 'failed')
  }

  function startAgain() {
    setNominee(null)
    setBundle(String(votingRules.bundles[0]))
    setOtherVotes('')
    setVote(null)
    goTo('choose')
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(vote.code)
      setCopied({ ok: true, text: 'Code copied.' })
    } catch {
      setCopied({
        ok: false,
        text: 'Your browser wouldn’t copy it. Write it down or take a screenshot.',
      })
    }
  }

  const heading = {
    choose: 'Who are you voting for?',
    votes: 'How many votes?',
    pay: `Pay ${formatCurrency(amount)}`,
    done: `Your ${votesLabel(votes)} are counted`,
    failed: 'Your payment didn’t go through',
  }[stage]
  const step = stageNumbers[stage]
  const paidWith = getPaymentMethod(vote?.method ?? method)

  return (
    <>
      <PageHeader
        title="Practice vote"
        intro="See how voting will work, from choosing a nominee to getting your receipt."
        breadcrumbs={[{ label: 'Awards', to: '/awards' }, { label: 'Practice vote' }]}
      />
      <Section>
        <StatusBanner title="This is a practice" className="mb-10">
          The nominees are made up and no money moves. Your practice vote stays in this browser tab
          and isn’t sent anywhere. For the real nominees and results, go to the awards page on
          Facebook.
        </StatusBanner>

        <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-14">
          <Card as="div">
            <p className="text-sm font-bold text-ink-muted">Step {step} of 4</p>
            <div className="mt-2 grid grid-cols-4 gap-1.5" aria-hidden="true">
              {[1, 2, 3, 4].map(number => (
                <span
                  key={number}
                  className={`h-1.5 rounded-sm transition-colors duration-base ${number <= step ? 'bg-primary-700' : 'bg-surface-muted'}`}
                />
              ))}
            </div>

            {/* Each step rises into place, so moving on (or back) is easy to follow. */}
            <div key={stage} className="rise-in">
              <h2 ref={headingRef} tabIndex={-1} className="section-title mt-6">
                {heading}
              </h2>

              {stage === 'choose' && (
                <>
                  <Field className="mt-6">
                    <Label htmlFor="practice-category">Award category</Label>
                    <Select
                      id="practice-category"
                      value={category.number}
                      onChange={event => changeCategory(event.target.value)}
                    >
                      {awardCategories2026.map(item => (
                        <option key={item.number} value={item.number}>
                          {item.number}. {item.title}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <fieldset
                    className="mt-6"
                    aria-describedby={nomineeError ? 'nominee-error' : undefined}
                  >
                    <legend className="label">Nominee</legend>
                    <div className="mt-3 grid gap-3">
                      {practiceNominees.map((name, index) => (
                        <Radio
                          key={name}
                          id={`practice-nominee-${index}`}
                          name="practice-nominee"
                          label={name}
                          checked={nominee === name}
                          onChange={() => chooseNominee(name)}
                        />
                      ))}
                    </div>
                    <div className="mt-3">
                      <InlineError id="nominee-error">{nomineeError}</InlineError>
                    </div>
                  </fieldset>
                  <Button className="mt-6" onClick={confirmNominee}>
                    Next
                  </Button>
                </>
              )}

              {stage === 'votes' && (
                <>
                  <p className="mt-2 text-ink-muted">
                    For <strong className="text-ink">{nominee}</strong>, in {category.title}.
                  </p>
                  <fieldset className="mt-6">
                    <legend className="label">
                      Votes, at {formatCurrency(votingRules.pricePerVote)} each
                    </legend>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {votingRules.bundles.map(count => (
                        <Radio
                          key={count}
                          id={`practice-bundle-${count}`}
                          name="practice-bundle"
                          label={`${count} votes`}
                          description={formatCurrency(count * votingRules.pricePerVote)}
                          checked={bundle === String(count)}
                          onChange={() => {
                            setBundle(String(count))
                            setVotesError('')
                          }}
                        />
                      ))}
                      <Radio
                        id="practice-bundle-other"
                        name="practice-bundle"
                        label="Another number"
                        description={`From ${votingRules.minimumVotes} to ${votingRules.maximumVotes}`}
                        className="sm:col-span-2"
                        checked={bundle === OTHER}
                        onChange={() => setBundle(OTHER)}
                      />
                    </div>
                  </fieldset>
                  {bundle === OTHER && (
                    <Field className="mt-5 max-w-xs">
                      <Label htmlFor="practice-vote-count">Number of votes</Label>
                      <Input
                        id="practice-vote-count"
                        inputMode="numeric"
                        autoComplete="off"
                        value={otherVotes}
                        invalid={Boolean(votesError)}
                        aria-describedby={
                          votesError ? 'vote-count-hint vote-count-error' : 'vote-count-hint'
                        }
                        onChange={event => {
                          setOtherVotes(event.target.value)
                          setVotesError('')
                        }}
                      />
                      <HelperText id="vote-count-hint">
                        {`A whole number from ${votingRules.minimumVotes} to ${votingRules.maximumVotes}.`}
                      </HelperText>
                      <InlineError id="vote-count-error">{votesError}</InlineError>
                    </Field>
                  )}
                  <p className="mt-6 text-lg" aria-live="polite">
                    {votesReady ? (
                      <>
                        Total: <strong>{formatCurrency(amount)}</strong> for {votesLabel(votes)}
                      </>
                    ) : (
                      'Type a number to see the total.'
                    )}
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Button onClick={confirmVotes}>Next</Button>
                    <Button variant="secondary" onClick={() => goTo('choose')}>
                      Back
                    </Button>
                  </div>
                </>
              )}

              {stage === 'pay' && (
                <>
                  <p className="mt-2 text-ink-muted">
                    {votesLabel(votes)} for <strong className="text-ink">{nominee}</strong>, in{' '}
                    {category.title}.
                  </p>
                  <fieldset className="mt-6">
                    <legend className="label">How would you like to pay?</legend>
                    <div className="mt-3 grid gap-3">
                      {paymentMethods.map(option => (
                        <Radio
                          key={option.id}
                          id={`practice-method-${option.id}`}
                          name="practice-method"
                          label={option.label}
                          description={option.description}
                          checked={method === option.id}
                          onChange={() => setMethod(option.id)}
                        />
                      ))}
                    </div>
                  </fieldset>
                  <p className="mt-6 rounded-card bg-surface-muted p-4">
                    When voting opens, you’ll finish paying on the payment provider’s secure page,
                    then come straight back here. We never see your card or bank details, and you
                    never send anyone a proof-of-payment slip. In this practice, no money moves.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Button onClick={() => pay('counted')}>
                      Pay {formatCurrency(amount)} (practice)
                    </Button>
                    <Button variant="secondary" onClick={() => goTo('votes')}>
                      Back
                    </Button>
                  </div>
                  <button type="button" className="text-link mt-3" onClick={() => pay('failed')}>
                    See what happens if a payment fails
                  </button>
                </>
              )}

              {stage === 'done' && vote && (
                <>
                  <p className="mt-2 max-w-xl text-lg">
                    We counted them as soon as your payment went through, and they stay counted.
                    Keep the code below.
                  </p>
                  <VoteRecord
                    className="mt-6"
                    code={vote.code}
                    status="counted"
                    facts={[
                      ['For', vote.nominee],
                      ['Category', category.title],
                      ['Votes', votesLabel(vote.votes)],
                      ['Paid', formatCurrency(vote.amount)],
                      ['Paid with', paidWith.label],
                      ['When', `${formatDate(vote.at)}, ${formatTime(vote.at)}`],
                    ]}
                  >
                    <p className="mt-5 text-ink-muted">
                      Use the code to check this vote at any time, and to find it in the full list
                      when the results go up. When voting opens, we can also send it to you by SMS
                      or email.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <ButtonLink to={`/awards/check-vote?code=${vote.code}`}>
                        Check this vote
                      </ButtonLink>
                      <Button variant="secondary" onClick={copyCode}>
                        Copy the code
                      </Button>
                      <Button variant="secondary" onClick={startAgain}>
                        Vote again
                      </Button>
                    </div>
                    <p
                      role="status"
                      className={`mt-3 font-bold ${copied?.ok ? 'text-success' : ''}`}
                    >
                      {copied?.text}
                    </p>
                  </VoteRecord>
                </>
              )}

              {stage === 'failed' && vote && (
                <>
                  <p className="mt-2 max-w-xl text-lg">
                    No votes were added, and you haven’t been charged. Because we only count votes
                    once the money is in, there is nothing to cancel later.
                  </p>
                  <VoteRecord
                    className="mt-6"
                    code={vote.code}
                    status="failed"
                    facts={[
                      ['For', vote.nominee],
                      ['Votes', `${votesLabel(vote.votes)}, not counted`],
                      ['Amount', `${formatCurrency(vote.amount)}, not charged`],
                      ['When', `${formatDate(vote.at)}, ${formatTime(vote.at)}`],
                    ]}
                  >
                    <div className="mt-5 flex flex-wrap gap-3">
                      <Button onClick={() => goTo('pay')}>Try paying again</Button>
                      <Button variant="secondary" onClick={() => goTo('votes')}>
                        Change the number of votes
                      </Button>
                    </div>
                  </VoteRecord>
                </>
              )}
            </div>
          </Card>

          <aside aria-labelledby="vote-know-title">
            <h2 id="vote-know-title" className="text-2xl">
              Good to know
            </h2>
            <ul className="mt-5 divide-y divide-border border-y border-border">
              {goodToKnow.map(item => (
                <li key={item} className="py-4">
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-3">
              <TextLink to="/awards/rules">Read the voting rules</TextLink>
            </p>
          </aside>
        </div>
      </Section>

      <CallToAction
        id="vote-next-title"
        title="How will anyone know the count is right?"
        copy="After the awards, every vote goes into a public list, without names. Anyone can add it up."
      >
        <ButtonLink to="/awards/results">See how results will look</ButtonLink>
        <ButtonLink to="/awards/check-vote" variant="secondary">
          Check a vote
        </ButtonLink>
      </CallToAction>
    </>
  )
}
