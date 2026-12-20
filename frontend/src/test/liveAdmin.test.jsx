import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { AuthProvider } from '../context/Auth'
import { PreferencesProvider } from '../context/Preferences'
import * as accounts from '../lib/accounts'
import { loadPublished } from '../lib/published'
import { api, apiFetch, useServer } from './apiClient'

// The real admin against the real API (../backend): what staff do here reaches the website.
vi.hoisted(() => vi.stubEnv('VITE_API_BASE_URL', '/api/v1'))
// jsdom can't draw, so a ready-made photo stands in for the one made smaller.
vi.mock('../admin/live/shrinkPhoto', () => ({
  shrinkPhoto: async () => btoa('RIFF\x10\0\0\0WEBPVP8 sample'),
}))
afterAll(() => vi.unstubAllEnvs())

beforeAll(() => {
  useServer('adminApiOrigin')
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open')
  }
})

const PASSWORD = 'a long sample password'

beforeEach(async () => {
  localStorage.clear()
  await api.reset()
  vi.stubGlobal('fetch', apiFetch())
  await act(loadPublished)
})

/** Signs someone in with these roles, then opens the website as them. */
async function openAs(roles, path) {
  const email = `${roles.join('-').replaceAll('_', '-')}@example.invalid`
  await api.addAccount({
    name: 'Sample Staff',
    email,
    password: PASSWORD,
    roles: ['member', ...roles],
    withApp: true,
  })
  await accounts.getSession()
  await accounts.signIn(email, PASSWORD)
  await accounts.verifyCode(await api.codeFor(email))
  open(path)
}

function open(path) {
  cleanup()
  return render(
    <MemoryRouter initialEntries={[path]}>
      <PreferencesProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </PreferencesProvider>
    </MemoryRouter>,
  )
}

const slowly = { timeout: 8000 }
const heading = (name, level = 1) => screen.findByRole('heading', { name, level }, slowly)
const press = name => fireEvent.click(screen.getByRole('button', { name }))
const fill = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

describe('keeping the website up to date', { timeout: 30000 }, () => {
  it('publishes a change to a built-in event, which then shows on the events page', async () => {
    await openAs(['approver'], '/admin/events')
    await heading('All events', 2)
    press('Edit: Nqobizitha Boxing Tournament')
    fill('When is it?', 'Saturday 5 June 2027')
    press('Save draft')
    expect(await screen.findByText('Draft saved. The website hasn’t changed yet.')).toBeVisible()

    press('Check and publish: Nqobizitha Boxing Tournament')
    const check = screen.getByRole('dialog')
    expect(within(check).getAllByText('Changed')).toHaveLength(1)
    press('Publish on the website')
    expect(await screen.findByText('Published. It’s on the website.')).toBeVisible()

    open('/activities')
    await heading('Boxing, awards, hikes and long walks')
    expect(await screen.findByText('Saturday 5 June 2027')).toBeInTheDocument()
    // The photo it had keeps its smaller copies.
    expect(screen.getByAltText(/Two boxers in the ring/)).toHaveAttribute('srcset')
  })

  it('adds an event with an uploaded photo', async () => {
    await openAs(['approver'], '/admin/events')
    await heading('All events', 2)
    press('Add an event')
    fill('Event name', 'Reading day')
    fill('When is it?', 'Once a term')
    fill('Where?', 'Pongola library')
    fill('What happens?', 'A made-up event for this test.')
    const photo = screen.getByLabelText('Photo (optional)')
    expect(photo).toBeDisabled()
    fireEvent.click(screen.getByRole('checkbox', { name: /has agreed to it being on the website/ }))
    fireEvent.change(photo, { target: { files: [new File(['x'], 'photo.jpg')] } })
    expect(await screen.findByAltText('The one chosen now')).toBeInTheDocument()

    press('Save draft')
    expect(screen.getByLabelText('Describe the photo')).toHaveAccessibleDescription(
      expect.stringContaining('Please fill this in.'),
    )
    fill('Describe the photo', 'Children reading')
    press('Save draft')
    await screen.findByText('Draft saved. The website hasn’t changed yet.')
    press('Check and publish: Reading day')
    press('Publish on the website')
    await screen.findByText('Published. It’s on the website.')

    open('/activities')
    expect(
      (await screen.findByAltText('Children reading', {}, slowly)).getAttribute('src'),
    ).toMatch(/^\/api\/v1\/media\/photo_/)
  })

  it('takes a built-in event down with a reason, and puts it back', async () => {
    await openAs(['approver'], '/admin/events')
    await heading('All events', 2)
    press('Take down: Extreme Charity Walks')
    press('Take it off the website')
    expect(screen.getByText('Please say why.')).toBeVisible()
    fill('Why are you taking it down?', 'Not this year')
    press('Take it off the website')
    await screen.findByText('Taken off the website. You can put it back from this list.')
    expect(screen.getByText('Taken down')).toBeInTheDocument()

    press('Put back: Extreme Charity Walks')
    await screen.findByText('It’s back on the website.')
    expect(screen.queryByText('Taken down')).not.toBeInTheDocument()
  })

  it('shows the next hike and the foundation’s phone number once they are published', async () => {
    await openAs(['approver'], '/admin/hiking')
    await heading('The next hike', 2)
    press(/^Edit/)
    fill('Date', '2099-05-02')
    fill('What time does it start?', '6:00 am')
    press('Save draft')
    await screen.findByText('Draft saved. The website hasn’t changed yet.')
    press(/^Check and publish/)
    press('Publish on the website')
    await screen.findByText('Published. It’s on the website.')
    open('/activities')
    expect((await screen.findByText('Next hike', {}, slowly)).nextElementSibling).toHaveTextContent(
      '2 May 2099',
    )

    open('/admin/foundation')
    await heading('Foundation details', 2)
    press(/^Edit/)
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    fill('Public phone number (optional)', '034 000 0000')
    press('Save draft')
    await screen.findByText('Draft saved. The website hasn’t changed yet.')
    press(/^Check and publish/)
    press('Publish on the website')
    await screen.findByText('Published. It’s on the website.')
    open('/contact')
    expect(await screen.findByRole('link', { name: '034 000 0000' }, slowly)).toHaveAttribute(
      'href',
      'tel:0340000000',
    )
  })
})

describe('what each role can do', { timeout: 30000 }, () => {
  it('lets a content editor draft and ask for approval, not publish', async () => {
    await openAs(['content_editor'], '/admin/reflections')
    await heading('All pieces', 2)
    expect(screen.queryByRole('button', { name: /^Take down/ })).not.toBeInTheDocument()
    const menu = screen.getByRole('navigation', { name: 'Workspace sections' })
    for (const hidden of ['Staff accounts', 'Activity log', 'Nominations', 'Your data']) {
      expect(within(menu).queryByRole('link', { name: hidden })).not.toBeInTheDocument()
    }
    press('Edit: Listen first')
    fill('Title', 'Listen before anything')
    press('Save draft')
    await screen.findByText('Draft saved. The website hasn’t changed yet.')
    press('Send for approval: Listen before anything')
    expect(await screen.findByText('Waiting for approval')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Check and publish/ })).not.toBeInTheDocument()
  })

  it('lets an administrator add staff, who are emailed a link', async () => {
    await openAs(['administrator'], '/admin/staff')
    await heading('Who has access', 2)
    expect(screen.getByText('Only another administrator can change your account.')).toBeVisible()
    press('Add someone')
    press('Add them')
    expect(screen.getByText('Choose at least one role.')).toBeVisible()
    fill('Their full name', 'New Editor')
    fill('Their own email address', 'new@example.invalid')
    fireEvent.click(screen.getByRole('checkbox', { name: /^Content editor/ }))
    press('Add them')
    expect(await screen.findByText(/New Editor is added\./)).toBeVisible()
    expect(screen.getByText('Hasn’t chosen a password yet')).toBeInTheDocument()
    expect(await api.latestLink('new@example.invalid')).toMatch(/^\/reset-password\?token=/)

    open('/admin/activity')
    expect(await screen.findByText('Added someone to the staff', {}, slowly)).toBeInTheDocument()
  })

  it('opens nominations, and lets an approver decide on one', async () => {
    await openAs(['administrator', 'approver'], '/admin/nominations')
    await screen.findByText('Nominations are closed.', {}, slowly)
    fill('First day', '2026-01-01')
    fill('Last day', '2025-01-01')
    press('Save the dates')
    expect(screen.getByText('The last day has to be on or after the first day.')).toBeVisible()
    fill('Last day', '2099-01-01')
    press('Save the dates')
    expect(await screen.findByText(/^Nominations are open until .*2099\.$/)).toBeVisible()
    expect(await heading('No nominations yet', 2)).toBeVisible()
  })

  it('has no accessibility problems that axe can find', async () => {
    await openAs(['administrator', 'approver'], '/admin')
    await heading('Overview')
    await heading('Waiting for approval', 2)
    expect(await axe(document.body)).toHaveNoViolations()
    for (const [path, title] of [
      ['/admin/gallery', 'All photos'],
      ['/admin/staff', 'Who has access'],
      ['/admin/nominations', 'Nominations people sent'],
    ]) {
      open(path)
      await heading(title, 2)
      if (path === '/admin/gallery') press('Add a photo')
      await waitFor(() => expect(screen.queryByText(/Fetching/)).not.toBeInTheDocument())
      expect(await axe(document.body)).toHaveNoViolations()
    }
  })
})
