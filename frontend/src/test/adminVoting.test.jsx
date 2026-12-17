import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import AdminWorkspace from '../admin/AdminWorkspace'
import { AuthProvider } from '../context/Auth'
import { PreferencesProvider } from '../context/Preferences'
import { AsStaff } from './asStaff'

beforeEach(() => localStorage.clear())

function renderVoting() {
  render(
    <MemoryRouter initialEntries={['/admin/elections']}>
      <PreferencesProvider>
        <AuthProvider>
          <AsStaff>
            <AdminWorkspace />
          </AsStaff>
        </AuthProvider>
      </PreferencesProvider>
    </MemoryRouter>,
  )
}

function fill(values) {
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  }
}

const valid = {
  'Nominations open': '2027-08-01',
  'Nominations close': '2027-08-31',
  'Voting opens': '2027-10-01T08:00',
  'Live count hidden from (optional)': '2027-11-13T18:00',
  'Voting closes': '2027-11-15T18:00',
}

describe('admin voting screen', () => {
  it('brings across dates saved by the earlier version of the screen', () => {
    localStorage.setItem(
      'nqobizitha-election-schedule-draft-v1',
      JSON.stringify({
        nominationsOpen: '2027-08-01',
        nominationsClose: '2027-08-31',
        registrationClose: '2027-09-10',
        votingOpen: '2027-10-01',
        votingClose: '2027-11-15',
      }),
    )
    renderVoting()
    expect(screen.getByLabelText('Nominations open')).toHaveValue('2027-08-01')
    expect(screen.getByLabelText('Voting opens')).toHaveValue('2027-10-01T00:00')
    expect(screen.getByLabelText('Voting closes')).toHaveValue('2027-11-15T23:59')
  })

  it('wants every date before the rules can be locked', () => {
    renderVoting()
    fireEvent.click(screen.getByRole('button', { name: 'Lock the rules' }))
    const first = screen.getByLabelText('Nominations open')
    expect(first).toHaveFocus()
    expect(first).toHaveAccessibleDescription('Fill this in before you lock the rules.')
  })

  it('keeps the dates in order', () => {
    renderVoting()
    fill({ ...valid, 'Live count hidden from (optional)': '2027-11-16T09:00' })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    const closes = screen.getByLabelText('Voting closes')
    expect(closes).toHaveFocus()
    expect(closes).toHaveAccessibleDescription(
      'The rules suggest 18:00. This needs to be later than the dates above it.',
    )
  })

  it('locks the rules, and only unlocks them with a reason that goes in the log', () => {
    renderVoting()
    fill(valid)
    fireEvent.change(screen.getByRole('textbox', { name: 'Price of one vote, in rand' }), {
      target: { value: '3' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Lock the rules' }))

    expect(screen.getByText(/^Locked\. When this is live/)).toBeInTheDocument()
    expect(screen.getByLabelText('Voting closes')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument()
    const log = screen.getByRole('region', { name: 'Change log' })
    expect(within(log).getByText('Locked the rules')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Change the locked rules' }))
    const reason = screen.getByRole('textbox', { name: 'Why do they need to change?' })
    fireEvent.change(reason, { target: { value: 'Typo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Unlock and record why' }))
    expect(reason).toHaveFocus()
    expect(screen.getByLabelText('Voting closes')).toBeDisabled()

    fireEvent.change(reason, {
      target: { value: 'The payment provider moved its maintenance to the closing day.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Unlock and record why' }))
    expect(screen.getByLabelText('Voting closes')).toBeEnabled()
    expect(
      within(log).getByText(
        'Reason: The payment provider moved its maintenance to the closing day.',
      ),
    ).toBeInTheDocument()

    const stored = JSON.parse(localStorage.getItem('nqobizitha.voting-setup.v1'))
    expect(stored).toMatchObject({ locked: false, form: { pricePerVote: '3' } })
    const entries = JSON.parse(localStorage.getItem('nqobizitha.voting-log.v1'))
    expect(entries.map(entry => entry.text)).toEqual(['Unlocked the rules', 'Locked the rules'])
  })
})
