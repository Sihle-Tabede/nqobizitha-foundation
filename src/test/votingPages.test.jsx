import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../App'
import { DemoAuthProvider } from '../context/DemoAuth'
import { PreferencesProvider } from '../context/Preferences'
import { exampleVotes } from '../data/exampleVotes'
import { formatCurrency } from '../lib/format'
import { PRACTICE_VOTES_KEY } from '../lib/practiceVotes'
import { makeVoteCode } from '../lib/voting'
import CheckVote from '../pages/CheckVote'
import VotingPreview from '../pages/VotingPreview'
import VotingResults from '../pages/VotingResults'
import VotingRules from '../pages/VotingRules'

beforeEach(() => sessionStorage.clear())

function renderPage(page, path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <PreferencesProvider>
        <DemoAuthProvider>{page}</DemoAuthProvider>
      </PreferencesProvider>
    </MemoryRouter>,
  )
}

const counted = exampleVotes.find(vote => vote.status === 'counted')
// Amounts are written the South African way, with a non-breaking space: "R 24".
const rand = amount => formatCurrency(amount)

describe('practice vote', () => {
  it('takes you from a nominee to a receipt you can check', async () => {
    renderPage(<VotingPreview />, '/awards/vote?category=3')

    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('Choose who you are voting for.')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Example nominee 1' })).toHaveFocus()

    fireEvent.click(screen.getByRole('radio', { name: 'Example nominee 2' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'How many votes?' })).toHaveFocus(),
    )

    fireEvent.click(screen.getByRole('radio', { name: /Another number/ }))
    const count = screen.getByRole('textbox', { name: 'Number of votes' })
    fireEvent.change(count, { target: { value: '3' } })
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(count).toHaveFocus()
    expect(count).toHaveAccessibleDescription(
      'A whole number from 5 to 500. The smallest number is 5.',
    )

    fireEvent.change(count, { target: { value: '12' } })
    expect(screen.getByText(/Total:/)).toHaveTextContent('Total: R 24 for 12 votes')
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(await screen.findByRole('heading', { name: `Pay ${rand(24)}` })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('radio', { name: /Instant EFT/ }))
    fireEvent.click(screen.getByRole('button', { name: `Pay ${rand(24)} (practice)` }))
    expect(
      await screen.findByRole('heading', { name: 'Your 12 votes are counted' }),
    ).toBeInTheDocument()

    const [saved] = JSON.parse(sessionStorage.getItem(PRACTICE_VOTES_KEY))
    expect(saved).toMatchObject({
      category: 3,
      nominee: 'Example nominee 2',
      votes: 12,
      amount: 24,
      method: 'eft',
      status: 'counted',
    })
    expect(screen.getByText(saved.code)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Check this vote' })).toHaveAttribute(
      'href',
      `/awards/check-vote?code=${saved.code}`,
    )
    expect(Object.keys(saved)).not.toEqual(expect.arrayContaining(['name', 'phone', 'email']))
  })

  it('shows that a failed payment adds nothing and charges nothing', async () => {
    renderPage(<VotingPreview />, '/awards/vote')
    fireEvent.click(screen.getByRole('radio', { name: 'Example nominee 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Next' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'See what happens if a payment fails' }),
    )
    expect(
      await screen.findByRole('heading', { name: 'Your payment didn’t go through' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Not counted')).toBeInTheDocument()
    expect(screen.getByText('R 10, not charged')).toBeInTheDocument()
  })
})

describe('vote checker', () => {
  it('finds an example vote from a code in the link', () => {
    renderPage(<CheckVote />, `/awards/check-vote?code=${counted.code.toLowerCase()}`)
    expect(screen.getByRole('heading', { name: 'These votes are counted' })).toBeInTheDocument()
    expect(screen.getByText(counted.code)).toBeInTheDocument()
  })

  it('finds a practice vote made in this tab', () => {
    const code = makeVoteCode()
    sessionStorage.setItem(
      PRACTICE_VOTES_KEY,
      JSON.stringify([
        {
          code,
          category: 1,
          nominee: 'Example nominee 3',
          votes: 5,
          amount: 10,
          method: 'card',
          status: 'failed',
          at: '2026-12-15T17:40:00.000Z',
        },
      ]),
    )
    renderPage(<CheckVote />, '/awards/check-vote')
    fireEvent.change(screen.getByRole('textbox', { name: 'Reference code' }), {
      target: { value: code },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByRole('heading', { name: 'These votes weren’t counted' })).toBeInTheDocument()
    expect(screen.getByText('The payment didn’t go through, so nobody was charged.')).toBeVisible()
  })

  it('tells a typing mistake apart from a code it can’t find', () => {
    renderPage(<CheckVote />, '/awards/check-vote')
    const input = screen.getByRole('textbox', { name: 'Reference code' })
    const last = counted.code.at(-1)
    const typo = counted.code.slice(0, -1) + (last === '2' ? '3' : '2')

    fireEvent.change(input, { target: { value: typo } })
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(input).toHaveFocus()
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent('There’s a mistake in that code.')

    let unknown = makeVoteCode()
    while (exampleVotes.some(vote => vote.code === unknown)) unknown = makeVoteCode()
    fireEvent.change(input, { target: { value: unknown } })
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(screen.getByRole('heading', { name: 'We can’t find that code' })).toBeInTheDocument()

    fireEvent.change(input, { target: { value: 'VOTE-AB12CD' } })
    fireEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(
      screen.getByRole('heading', { name: 'That code isn’t from this website' }),
    ).toBeInTheDocument()
  })
})

describe('results', () => {
  it('says it is an example, adds up, and proves the list has not changed', async () => {
    renderPage(<VotingResults />, '/awards/results')
    expect(screen.getByRole('note')).toHaveTextContent('These results are an example.')
    const [inTotals] = screen.getAllByText('Example nominee 1')
    expect(inTotals.closest('li')).toHaveTextContent('Example nominee 1Most votes630 votes (41%)')
    expect(
      await screen.findByText(/gives the same fingerprint, so it hasn’t changed/),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Not counted' }))
    expect(screen.getByText('Showing 14 of 14 payments')).toBeInTheDocument()
    const rows = within(screen.getByRole('table')).getAllByRole('row')
    expect(rows).toHaveLength(15)
  })
})

describe('rules and the old voter check', () => {
  it('shows the rules as a proposal', () => {
    renderPage(<VotingRules />, '/awards/rules')
    expect(screen.getByRole('note')).toHaveTextContent('These rules are a proposal.')
    expect(screen.getByText('Who can vote')).toBeInTheDocument()
  })

  it('sends the old voter check address to the rules', async () => {
    renderPage(<App />, '/awards/eligibility')
    expect(
      // The page's code loads on demand, which takes longer while every test file runs at once.
      await screen.findByRole('heading', { level: 1, name: 'Voting rules' }, { timeout: 5000 }),
    ).toBeInTheDocument()
  })
})

describe('accessibility', () => {
  it.each([
    ['practice vote', <VotingPreview key="vote" />, '/awards/vote'],
    ['vote checker', <CheckVote key="check" />, `/awards/check-vote?code=${counted.code}`],
    ['results', <VotingResults key="results" />, '/awards/results'],
    ['rules', <VotingRules key="rules" />, '/awards/rules'],
  ])('finds no problems on the %s page', async (_, page, path) => {
    const { container } = renderPage(page, path)
    expect(await axe(container)).toHaveNoViolations()
  })
})
