import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { AuthProvider } from '../context/Auth'
import { PreferencesProvider } from '../context/Preferences'
import { api, apiFetch } from './apiClient'

// This file runs with accounts open, as `npm run dev` does: the website talks to the real
// API (../backend), which src/test/apiServer.js starts with an empty database, and the admin is
// in the build. The switches are read as the code first loads, so they are set before
// anything is imported.
vi.hoisted(() => {
  vi.stubEnv('VITE_API_BASE_URL', '/api/v1')
  vi.stubEnv('VITE_ENABLE_ADMIN_PREVIEW', 'true')
})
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

// Made-up people on a domain that can't receive email (.invalid), added before each test.
const people = {
  member: { name: 'Sample Member', email: 'member@example.invalid', roles: ['member'] },
  admin: {
    name: 'Sample Administrator',
    email: 'admin@example.invalid',
    roles: ['member', 'administrator'],
    withApp: true,
  },
  // Has never signed in, so is asked to set up an authenticator app first.
  editor: {
    name: 'Sample Editor',
    email: 'editor@example.invalid',
    roles: ['member', 'content_editor'],
  },
}
const PASSWORD = 'a long sample password'

beforeEach(async () => {
  localStorage.clear()
  sessionStorage.clear()
  await api.reset()
  for (const person of Object.values(people)) {
    await api.addAccount({ ...person, password: PASSWORD })
  }
  vi.stubGlobal('fetch', apiFetch())
})

function renderSite(path) {
  cleanup()
  render(
    <MemoryRouter initialEntries={[path]}>
      <PreferencesProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </PreferencesProvider>
    </MemoryRouter>,
  )
}

const slowly = { timeout: 5000 }
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

async function signIn(email, password) {
  type('Email address', email)
  type('Password', password)
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

async function openSignIn(path = '/sign-in') {
  renderSite(path)
  await screen.findByLabelText('Email address', {}, slowly)
}

describe('joining', { timeout: 20000 }, () => {
  it('makes an account, confirms the email and signs in', async () => {
    renderSite('/sign-up')
    await screen.findByLabelText('Your name', {}, slowly)
    type('Your name', 'Sample Person')
    type('Email address', 'sample@example.invalid')
    type('Choose a password', 'three random words')
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'I’ve read how you look after my details' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Make my account' }))

    const heading = await screen.findByRole('heading', { name: 'Check your email' }, slowly)
    await waitFor(() => expect(heading).toHaveFocus())
    expect(screen.getByText('sample@example.invalid')).toBeInTheDocument()

    renderSite(await api.latestLink('sample@example.invalid'))
    expect(
      await screen.findByRole('heading', { name: 'Your email address is confirmed' }, slowly),
    ).toBeInTheDocument()

    await openSignIn()
    await signIn('sample@example.invalid', 'three random words')
    expect(
      await screen.findByRole('heading', { name: 'Your account', level: 1 }, slowly),
    ).toBeInTheDocument()
    expect(screen.getByText(/Hello, Sample Person\./)).toBeInTheDocument()
    expect(
      within(screen.getAllByRole('banner')[0]).getByRole('link', { name: 'Account' }),
    ).toBeVisible()
  })

  it('lists what needs fixing before sending anything', async () => {
    renderSite('/sign-up')
    await screen.findByLabelText('Your name', {}, slowly)
    type('Choose a password', 'short')
    fireEvent.click(screen.getByRole('button', { name: 'Make my account' }))
    const box = screen.getByRole('heading', { name: 'There are 4 things to fix' }).parentElement
    await waitFor(() => expect(box).toHaveFocus())
    expect(within(box).getByRole('link', { name: 'Use at least 12 characters.' })).toBeVisible()
    expect(await api.emails()).toHaveLength(0)
  })
})

describe('signing in', { timeout: 20000 }, () => {
  it('doesn’t say whether the address or the password was wrong', async () => {
    await openSignIn()
    await signIn(people.member.email, 'not the password')
    expect(
      await screen.findByText(
        'The email address or password isn’t right. Check both and try again.',
        {},
        slowly,
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'We couldn’t sign you in' })).toBeInTheDocument()
  })

  it('shows the password when asked', async () => {
    await openSignIn()
    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('type', 'password')
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Show password' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('sends people to sign in before nominating, then back to the form', async () => {
    renderSite('/awards/nominate?category=3')
    expect(await screen.findByText('Sign in to nominate someone.', {}, slowly)).toBeInTheDocument()
    await signIn(people.member.email, PASSWORD)
    expect(
      await screen.findByRole('heading', { name: 'Nominate someone', level: 1 }, slowly),
    ).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Award category' })).toHaveValue('3')
  })

  it('asks staff for the code from their app, then opens the admin', async () => {
    await openSignIn()
    await signIn(people.admin.email, PASSWORD)
    const heading = await screen.findByRole(
      'heading',
      { name: 'Enter the code from your app' },
      slowly,
    )
    await waitFor(() => expect(heading).toHaveFocus())

    type('6-digit code', '123')
    fireEvent.click(screen.getByRole('button', { name: 'Carry on' }))
    expect(
      within(
        screen.getByRole('heading', { name: 'There is 1 thing to fix' }).parentElement,
      ).getByRole('link', { name: 'Enter the 6 digits from your app.' }),
    ).toBeVisible()

    type('6-digit code', await api.codeFor(people.admin.email))
    fireEvent.click(screen.getByRole('button', { name: 'Carry on' }))
    expect(
      await screen.findByRole('heading', { name: 'Overview', level: 1 }, slowly),
    ).toBeInTheDocument()
    expect(screen.getByText('Signed in as Sample Administrator')).toBeInTheDocument()
  })

  it('sets up an app the first time and shows the recovery codes once', async () => {
    await openSignIn()
    await signIn(people.editor.email, PASSWORD)
    await screen.findByRole('heading', { name: 'Set up two-step sign-in' }, slowly)
    type('6-digit code', await api.codeFor(people.editor.email))
    fireEvent.click(screen.getByRole('button', { name: 'Finish setting up' }))

    const codes = await screen.findByRole('list', { name: 'Recovery codes' }, slowly)
    expect(within(codes).getAllByRole('listitem')).toHaveLength(8)
    fireEvent.click(screen.getByRole('button', { name: 'I’ve saved them, carry on' }))
    await screen.findByRole('heading', { name: 'Overview', level: 1 }, slowly)

    // A content editor sees the website's sections, not the awards'.
    const menu = screen.getByRole('navigation', { name: 'Workspace sections' })
    expect(within(menu).getByRole('link', { name: 'Events' })).toBeVisible()
    expect(within(menu).queryByRole('link', { name: 'Voting' })).not.toBeInTheDocument()
  })

  it('tells a member the admin is for staff', async () => {
    await openSignIn('/admin')
    await signIn(people.member.email, PASSWORD)
    // The admin isn't somewhere a member is sent back to: they land on their account.
    await screen.findByRole('heading', { name: 'Your account', level: 1 }, slowly)

    renderSite('/admin/events')
    expect(
      await screen.findByRole('heading', { name: 'This page is for our staff' }, slowly),
    ).toBeInTheDocument()
  })
})

describe('forgotten passwords', { timeout: 20000 }, () => {
  it('emails a link, then takes a new password', async () => {
    renderSite('/forgot-password')
    await screen.findByLabelText('Email address', {}, slowly)
    type('Email address', people.member.email)
    fireEvent.click(screen.getByRole('button', { name: 'Send me a link' }))
    expect(await screen.findByText(/If there’s an account for/, {}, slowly)).toBeInTheDocument()

    renderSite(await api.latestLink(people.member.email))
    await screen.findByLabelText('New password', {}, slowly)
    type('New password', 'a brand new passphrase')
    fireEvent.click(screen.getByRole('button', { name: 'Save my new password' }))
    expect(
      await screen.findByRole('heading', { name: 'Your password has changed' }, slowly),
    ).toBeInTheDocument()

    await openSignIn()
    await signIn(people.member.email, 'a brand new passphrase')
    await screen.findByRole('heading', { name: 'Your account', level: 1 }, slowly)
  })

  it('says when a link has been used already', async () => {
    renderSite('/reset-password?token=made-up')
    await screen.findByLabelText('New password', {}, slowly)
    type('New password', 'a brand new passphrase')
    fireEvent.click(screen.getByRole('button', { name: 'Save my new password' }))
    expect(
      await screen.findByRole('heading', { name: 'This link doesn’t work any more' }, slowly),
    ).toBeInTheDocument()
  })
})

describe('your account', { timeout: 20000 }, () => {
  async function signInAsMember() {
    await openSignIn()
    await signIn(people.member.email, PASSWORD)
    await screen.findByRole('heading', { name: 'Your account', level: 1 }, slowly)
  }

  // Moves to a part of the account with the account menu.
  async function openPart(label) {
    const menu = screen.getByRole('navigation', { name: 'Your account' })
    fireEvent.click(within(menu).getByRole('link', { name: label }))
    return screen.findByRole('heading', { name: label, level: 1 }, slowly)
  }

  it('shows an overview of each part, with a menu to move between them', async () => {
    await signInAsMember()
    expect(screen.getByText(/Hello, Sample Member\./)).toBeInTheDocument()
    for (const part of ['Your nominations', 'Your details', 'Sign-in and security']) {
      expect(screen.getByRole('heading', { name: part, level: 2 })).toBeInTheDocument()
    }
    expect(await screen.findByText('You haven’t sent a nomination yet.', {}, slowly)).toBeVisible()
    const menu = screen.getByRole('navigation', { name: 'Your account' })
    expect(within(menu).getByRole('link', { name: 'Overview' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await openPart('Sign-in and security')
    // Each part is a new page, so the menu is drawn again.
    const menuNow = screen.getByRole('navigation', { name: 'Your account' })
    expect(within(menuNow).getByRole('link', { name: 'Sign-in and security' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('heading', { name: 'Change your password' })).toBeInTheDocument()
  })

  it('changes the name and signs out', async () => {
    await signInAsMember()
    await openPart('Your details')
    type('Name', 'Renamed Member')
    fireEvent.click(screen.getByRole('button', { name: 'Save my name' }))
    expect(await screen.findByText('Saved.')).toBeInTheDocument()
    const menu = screen.getByRole('navigation', { name: 'Your account' }).parentElement
    expect(within(menu).getByText('Renamed Member')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    await screen.findByLabelText('Email address', {}, slowly)
    expect(
      within(screen.getAllByRole('banner')[0]).getByRole('link', { name: 'Sign in' }),
    ).toBeVisible()
  })

  it('says so when the session has ended on the server', async () => {
    await signInAsMember()
    await openPart('Your details')
    await api.endSessions()
    type('Name', 'Anyone')
    fireEvent.click(screen.getByRole('button', { name: 'Save my name' }))
    expect(
      await screen.findByText(
        'You’ve been signed out because your session ended. Please sign in again.',
        {},
        slowly,
      ),
    ).toBeInTheDocument()
  })

  it('closes the account once the password is typed', async () => {
    await signInAsMember()
    await openPart('Sign-in and security')
    fireEvent.click(screen.getByRole('button', { name: 'Close my account' }))
    const dialog = screen.getByRole('dialog', { name: 'Close your account?' })
    fireEvent.change(within(dialog).getByLabelText('Password'), {
      target: { value: PASSWORD },
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close my account' }))
    expect(await screen.findByText(/Your account is closed/, {}, slowly)).toBeInTheDocument()
    expect(await api.accountEmails()).not.toContain(people.member.email)
  })
})

describe('nominating', { timeout: 30000 }, () => {
  async function fillIn() {
    const answers = {
      'Their name': 'Sample Nominee',
      'Area or community': 'Ncotshane',
      'What do they do?': 'Maskandi musician',
      'Why do they deserve this award?':
        'They teach young people to play guitar every Saturday at the hall.',
    }
    for (const [question, answer] of Object.entries(answers)) {
      fireEvent.change(screen.getByRole('textbox', { name: question }), {
        target: { value: answer },
      })
    }
    for (const box of screen.getAllByRole('checkbox')) fireEvent.click(box)
    fireEvent.click(screen.getByRole('button', { name: 'Check my nomination' }))
    await screen.findByRole('heading', { name: 'Check what you wrote' })
  }

  async function openForm() {
    renderSite('/awards/nominate?category=1')
    await screen.findByLabelText('Email address', {}, slowly)
    await signIn(people.member.email, PASSWORD)
    await screen.findByRole('heading', { name: 'Nominate someone', level: 1 }, slowly)
  }

  it('sends nothing while nominations are closed', async () => {
    await openForm()
    expect(await screen.findByText('Nominations aren’t open yet.', {}, slowly)).toBeInTheDocument()
    await fillIn()
    expect(screen.getByText('This has not been sent to anyone.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Send my nomination' })).not.toBeInTheDocument()
  })

  it('sends a nomination while they are open, then lists it on the account page', async () => {
    await api.openNominations(true)
    await openForm()
    expect(await screen.findByText('Nominations are open.', {}, slowly)).toBeInTheDocument()
    await fillIn()
    fireEvent.click(screen.getByRole('button', { name: 'Send my nomination' }))
    const thanks = await screen.findByRole(
      'heading',
      { name: 'Thank you. We’ve received your nomination' },
      slowly,
    )
    await waitFor(() => expect(thanks).toHaveFocus())
    expect(screen.getByText(/^NOM-/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: 'See your nominations' }))
    expect(await screen.findByText('Sample Nominee', {}, slowly)).toBeInTheDocument()
    expect(screen.getByText('Received')).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('button', { name: 'Withdraw the nomination of Sample Nominee' }),
    )
    const dialog = screen.getByRole('dialog', { name: 'Withdraw this nomination?' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Withdraw it' }))
    expect(await screen.findByText('Withdrawn', {}, slowly)).toBeInTheDocument()
  })

  it('says so when nominations close before it is sent', async () => {
    await api.openNominations(true)
    await openForm()
    await screen.findByText('Nominations are open.', {}, slowly)
    await fillIn()
    await api.openNominations(false)
    fireEvent.click(screen.getByRole('button', { name: 'Send my nomination' }))
    expect(
      await screen.findByText('Nominations have closed, so we couldn’t send this one.', {}, slowly),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Send my nomination' })).not.toBeInTheDocument()
  })
})
