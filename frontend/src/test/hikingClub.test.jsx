import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import HikingClub from '../components/HikingClub'
import { PreferencesProvider } from '../context/Preferences'

const show = now =>
  render(
    <MemoryRouter>
      <PreferencesProvider>
        <HikingClub now={new Date(now)} />
      </PreferencesProvider>
    </MemoryRouter>,
  )

describe('hiking club', () => {
  it('opens WhatsApp with the club’s number', () => {
    show('2026-12-20')
    expect(screen.getByRole('link', { name: /Register on WhatsApp/ }).getAttribute('href')).toMatch(
      /^https:\/\/wa\.me\/27769730537\?text=/,
    )
    expect(screen.getByText('076 973 0537')).toBeInTheDocument()
  })

  it('never shows a hike that has been as still to come', () => {
    const { unmount } = show('2026-07-04T20:00:00+02:00')
    expect(screen.getByText('Next hike').nextElementSibling).toHaveTextContent('4 July 2026')
    unmount()
    show('2026-07-05T00:00:00+02:00')
    expect(screen.getByText('Next hike').nextElementSibling).toHaveTextContent('Coming soon')
    expect(screen.getByText('Our last hike').nextElementSibling).toHaveTextContent('4 July 2026')
    expect(screen.getByText(/We’ll announce the date of the next hike here/)).toBeInTheDocument()
  })

  it('has no accessibility problems that axe can find', async () => {
    const { container } = show('2026-12-20')
    expect(await axe(container)).toHaveNoViolations()
  })
})
