import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { DemoAuthProvider } from '../context/DemoAuth'
import { PreferencesProvider } from '../context/Preferences'
import { readActivity } from '../lib/activityLog'

// This file runs with the admin preview switched on, as `npm run dev` does. The switch is
// read as the code first loads, so it is set before anything is imported. Other test files
// run with it off, as a normal build does.
vi.hoisted(() => vi.stubEnv('VITE_ENABLE_ADMIN_PREVIEW', 'true'))
afterAll(() => vi.unstubAllEnvs())

// jsdom has <dialog> but not showModal() or close(), so stand in for them.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
})

afterEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})

function renderSite(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <PreferencesProvider>
        <DemoAuthProvider>
          <App />
        </DemoAuthProvider>
      </PreferencesProvider>
    </MemoryRouter>,
  )
}

// Pages load on demand, which takes longer while every test file runs at once.
const slowly = { timeout: 5000 }
const findAdminButton = () =>
  screen.findByRole('button', { name: 'Open the admin preview' }, slowly)

describe('opening the admin preview', { timeout: 15000 }, () => {
  it('opens from the sign-in page, says plainly that it is not secure, and logs the visit', async () => {
    renderSite('/sign-in')
    fireEvent.click(await findAdminButton())

    expect(await screen.findByRole('heading', { name: 'Overview', level: 1 }, slowly)).toBeVisible()
    expect(screen.getByText('Local preview only.')).toBeInTheDocument()
    expect(screen.getByText(/Not secure\. Data stays in this browser\./)).toBeInTheDocument()
    const recently = screen.getByRole('region', { name: 'Recently' })
    expect(within(recently).getByText('Opened the admin preview')).toBeInTheDocument()
  })

  it('goes back to the section someone asked for once the preview is open', async () => {
    renderSite('/admin/events')
    fireEvent.click(await findAdminButton())
    expect(await screen.findByRole('heading', { name: 'Events', level: 1 }, slowly)).toBeVisible()
    expect(screen.getByRole('link', { name: 'Events', current: 'page' })).toBeInTheDocument()
  })

  it('asks search engines to leave the admin out, and only the admin', async () => {
    const robots = () => document.head.querySelector('meta[name="robots"]')
    renderSite('/sign-in')
    expect(robots()).toBeNull()
    fireEvent.click(await findAdminButton())
    await screen.findByRole('heading', { name: 'Overview', level: 1 }, slowly)
    expect(robots()).toHaveAttribute('content', 'noindex, nofollow')

    fireEvent.click(screen.getByRole('link', { name: 'Back to the website' }))
    await screen.findByRole('banner', {}, slowly)
    expect(robots()).toBeNull()
  })

  it('shows an Admin link in the site header while the preview is open', async () => {
    renderSite('/sign-in')
    fireEvent.click(await findAdminButton())
    fireEvent.click(await screen.findByRole('link', { name: 'Back to the website' }, slowly))

    const header = await screen.findByRole('banner', {}, slowly)
    expect(within(header).getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin')
    expect(within(header).queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument()
  })

  it('logs signing out and asks again next time', async () => {
    renderSite('/sign-in')
    fireEvent.click(await findAdminButton())
    await screen.findByRole('heading', { name: 'Overview', level: 1 }, slowly)
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign out' })[0])

    expect(await findAdminButton()).toBeVisible()
    expect(readActivity().map(entry => entry.text)).toEqual([
      'Signed out',
      'Opened the admin preview',
    ])
  })
})
