import { useEffect, useState } from 'react'
import VoteTotals, { votesLabel } from '../components/VoteTotals'
import {
  Accordion,
  Badge,
  Button,
  ButtonLink,
  CallToAction,
  FactList,
  FilterChips,
  PageHeader,
  Section,
  SectionHeading,
  StatusBanner,
  Steps,
  TextLink,
  Timeline,
} from '../components/ui'
import { exampleElection, exampleVotes, formatVotingMoment } from '../data/exampleVotes'
import { votingRules } from '../data/votingRules'
import { formatCurrency, formatNumber } from '../lib/format'
import { countVotes, fingerprintOf, voteStatuses, votesToCsv } from '../lib/voting'

// Everything on this page comes from the made-up example vote in src/data/exampleVotes.js.
const FILE_NAME = 'example-votes.csv'
const csv = votesToCsv(exampleVotes)
const count = countVotes(exampleVotes, exampleElection.nominees)
const whileHidden = countVotes(
  exampleVotes.filter(vote => vote.whileHidden),
  exampleElection.nominees,
)
const hiddenPayments = whileHidden.totals.reduce((sum, row) => sum + row.payments, 0)
const ROWS_AT_FIRST = 20

const filters = [
  { value: 'all', label: 'All' },
  { value: 'counted', label: 'Counted' },
  { value: 'not-counted', label: 'Not counted' },
  { value: 'hidden', label: 'While the count was hidden' },
]
const matches = {
  all: () => true,
  counted: vote => vote.status === 'counted',
  'not-counted': vote => vote.status !== 'counted',
  hidden: vote => vote.whileHidden,
}

function payments(number, rest) {
  return `${formatNumber(number)} ${number === 1 ? 'payment' : 'payments'}${rest}`
}

const facts = [
  ['Votes counted', formatNumber(count.votes)],
  [
    'Money received',
    `${formatCurrency(count.amount)}, which is ${formatNumber(count.votes)} votes at ${formatCurrency(votingRules.pricePerVote)}`,
  ],
  ['Didn’t go through', payments(count.notCounted.failed, ', nobody charged')],
  ['Not finished in time', payments(count.notCounted.expired, ', nobody charged')],
  ['Paid after voting closed', payments(count.notCounted.late, ', refunded')],
  ['Reversed by the bank later', payments(count.notCounted.reversed, ', votes removed')],
]

const timeline = [
  { label: 'Voting opened', date: formatVotingMoment(exampleElection.opens) },
  { label: 'Live count hidden', date: formatVotingMoment(exampleElection.hidden) },
  {
    label: 'Voting closed and the list’s fingerprint was published',
    date: formatVotingMoment(exampleElection.closes),
  },
  { label: 'Every vote checked against the payments', date: `Day ${exampleElection.checkedDay}` },
  { label: 'Winners announced at the awards night', date: `Day ${exampleElection.awardsNightDay}` },
  { label: 'Full count and list published here', date: `Day ${exampleElection.publishedDay}` },
  { label: 'Questions closed and results final', date: `Day ${exampleElection.queriesCloseDay}` },
]

const checkSteps = [
  {
    title: 'Download the list',
    copy: 'One line for every payment: its reference code, when it came in, the nominee, and whether it counted.',
  },
  {
    title: 'Add it up',
    copy: 'Open it in a spreadsheet and add up the counted_votes column for each nominee. You’ll get the totals at the top of this page.',
  },
  {
    title: 'Find your own vote',
    copy: 'Look for your reference code in the list, or type it into the vote checker.',
  },
]

const fingerprintHelp = [
  {
    title: 'How do I check the fingerprint myself?',
    copy: (
      <>
        <p>
          Download the list, then type one of these in the folder you saved it to. If the long code
          it gives you is the same as ours, your file is exactly the list we published.
        </p>
        <ul className="mt-3 space-y-2">
          <li>
            Windows (Command Prompt):{' '}
            <code className="break-all font-mono text-ink">
              certutil -hashfile {FILE_NAME} SHA256
            </code>
          </li>
          <li>
            Mac (Terminal):{' '}
            <code className="break-all font-mono text-ink">shasum -a 256 {FILE_NAME}</code>
          </li>
          <li>
            Linux: <code className="break-all font-mono text-ink">sha256sum {FILE_NAME}</code>
          </li>
        </ul>
      </>
    ),
  },
]

function downloadList() {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  const link = document.createElement('a')
  link.href = url
  link.download = FILE_NAME
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export default function VotingResults() {
  const [filter, setFilter] = useState('all')
  const [showAll, setShowAll] = useState(false)
  const [fingerprint, setFingerprint] = useState(undefined)
  const [downloaded, setDownloaded] = useState('')

  useEffect(() => {
    let current = true
    fingerprintOf(csv).then(value => {
      if (current) setFingerprint(value)
    })
    return () => {
      current = false
    }
  }, [])

  const listed = exampleVotes.filter(matches[filter])
  const rows = showAll ? listed : listed.slice(0, ROWS_AT_FIRST)
  const matchesPublished = fingerprint === exampleElection.publishedFingerprint

  function download() {
    downloadList()
    setDownloaded('Your browser is downloading the list.')
  }

  return (
    <>
      <PageHeader
        title="Results"
        intro="After every awards, we’ll publish the count for each nominee and every vote behind it, so anyone can check the result."
        breadcrumbs={[{ label: 'Awards', to: '/awards' }, { label: 'Results' }]}
      />

      <Section aria-labelledby="results-count-title">
        <StatusBanner title="These results are an example" className="mb-12">
          The category, nominees, votes and times are made up, to show what we’ll publish. Times are
          counted in voting days. For the 2026 results, go to the awards page on Facebook.
        </StatusBanner>

        <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <h2 id="results-count-title" className="section-title">
              {exampleElection.category}
            </h2>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              <Badge tone="success">Final</Badge>
              <span className="text-ink-muted">
                Checked against the payments, and confirmed on day {exampleElection.queriesCloseDay}
                .
              </span>
            </p>
            <VoteTotals className="mt-8" totals={count.totals} />
          </div>
          <div>
            <h3 className="font-sans text-xl tracking-normal">Every payment, added up</h3>
            <FactList className="mt-4" facts={facts} />
            <p className="mt-4 text-ink-muted">
              Only payments the payment provider confirmed before voting closed are counted.
            </p>
          </div>
        </div>
      </Section>

      <Section tone="tint" aria-labelledby="results-hidden-title">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-14">
          <div>
            <SectionHeading
              id="results-hidden-title"
              title="While the live count was hidden"
              copy={`The rules said from the start that the live count would be hidden for the last ${votingRules.hiddenHours} hours. These votes came in during that time, from ${payments(hiddenPayments, '')}. They’re marked in the list below.`}
            />
            <FactList
              className="mt-6"
              facts={whileHidden.totals.map(row => [row.nominee, votesLabel(row.votes)])}
            />
          </div>
          <div>
            <h2 id="results-timeline-title" className="section-title">
              How the vote went
            </h2>
            <Timeline className="mt-6" items={timeline} />
          </div>
        </div>
      </Section>

      <Section id="every-vote" aria-labelledby="results-list-title">
        <SectionHeading
          id="results-list-title"
          title="Every vote"
          copy="Each line is one payment. There are no names, phone numbers or email addresses, only the reference code each voter got on their receipt."
        />
        <FilterChips
          className="mt-8"
          label="Show"
          options={filters}
          value={filter}
          onChange={value => {
            setFilter(value)
            setShowAll(false)
          }}
        />
        <p className="mt-3 text-sm text-ink-muted" role="status">
          Showing {rows.length} of {payments(listed.length, '')}
        </p>

        <table className="mt-4 w-full text-left">
          <caption className="sr-only">Payments in the example vote</caption>
          <thead className="border-b-2 border-primary-700 text-sm">
            <tr>
              <th scope="col" className="py-3 pr-4">
                Reference
              </th>
              <th scope="col" className="hidden py-3 pr-4 sm:table-cell">
                When
              </th>
              <th scope="col" className="hidden py-3 pr-4 md:table-cell">
                Nominee
              </th>
              <th scope="col" className="py-3 pr-4 text-right">
                Votes
              </th>
              <th scope="col" className="py-3">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map(vote => {
              const status = voteStatuses[vote.status]
              return (
                <tr key={vote.code} className="align-top">
                  <td className="py-3 pr-4">
                    <span className="font-mono font-bold">{vote.code}</span>
                    <span className="mt-1 block text-sm text-ink-muted md:hidden">
                      {vote.nominee}
                      <span className="sm:hidden">, {formatVotingMoment(vote)}</span>
                    </span>
                  </td>
                  <td className="hidden py-3 pr-4 tabular-nums sm:table-cell">
                    {formatVotingMoment(vote)}
                  </td>
                  <td className="hidden py-3 pr-4 md:table-cell">{vote.nominee}</td>
                  <td className="py-3 pr-4 text-right tabular-nums">{vote.votes}</td>
                  <td className="py-3">
                    <Badge tone={status.tone} className="whitespace-nowrap">
                      {status.label}
                    </Badge>
                    {vote.whileHidden && (
                      <span className="mt-1 block text-sm text-ink-muted">While hidden</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {listed.length > rows.length && (
          <Button variant="secondary" className="mt-5" onClick={() => setShowAll(true)}>
            Show all {payments(listed.length, '')}
          </Button>
        )}

        <div className="mt-12 grid gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <h3 className="font-sans text-xl tracking-normal">Download the list</h3>
            <p className="mt-2 text-ink-muted">
              A spreadsheet file (CSV) with every payment, {formatNumber(exampleVotes.length)}{' '}
              lines.
            </p>
            <Button className="mt-4" onClick={download}>
              Download every vote
            </Button>
            <p role="status" className="mt-3 font-bold text-success">
              {downloaded}
            </p>
          </div>
          <div>
            <h3 className="font-sans text-xl tracking-normal">The list’s fingerprint</h3>
            <p className="mt-2 max-w-prose text-ink-muted">
              We publish it the moment voting closes, before anyone knows who won. Change even one
              number in the list and the fingerprint changes, so nobody, us included, can quietly
              change the votes afterwards.
            </p>
            <p className="mt-4 text-sm font-bold">Published when voting closed</p>
            <p className="mt-1 break-all font-mono text-sm">
              {exampleElection.publishedFingerprint}
            </p>
            <p className="mt-4 text-sm font-bold" aria-live="polite">
              {fingerprint === undefined && 'Working out the fingerprint of the list above…'}
              {fingerprint === null &&
                'Your browser can’t work out fingerprints, but you can on your computer (see below).'}
              {fingerprint && matchesPublished && (
                <span className="text-success">
                  The list above gives the same fingerprint, so it hasn’t changed since voting
                  closed.
                </span>
              )}
              {fingerprint && !matchesPublished && (
                <span className="text-danger">
                  The list above gives a different fingerprint, so it has changed since voting
                  closed.
                </span>
              )}
            </p>
            <Accordion className="mt-5" items={fingerprintHelp} />
          </div>
        </div>
      </Section>

      <Section tone="tint" aria-labelledby="results-check-title">
        <SectionHeading id="results-check-title" title="Check it yourself" />
        <Steps steps={checkSteps} />
        <p className="mt-6">
          <TextLink to="/awards/check-vote">Check a vote</TextLink>
        </p>
      </Section>

      <CallToAction
        id="results-query-title"
        title="Something doesn’t add up?"
        copy={`Tell us within ${votingRules.queryDays} days of the results going up. Someone who didn’t run the vote will look into it and reply within ${votingRules.replyWorkingDays} working days, and we’ll publish what we found here.`}
      >
        <ButtonLink to="/contact">Contact us</ButtonLink>
        <ButtonLink to="/awards/rules" variant="secondary">
          Read the voting rules
        </ButtonLink>
      </CallToAction>
    </>
  )
}
