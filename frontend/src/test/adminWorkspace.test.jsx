import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { ADMIN_STORAGE_KEY } from '../admin/adminData'
import AdminWorkspace from '../admin/AdminWorkspace'
import App from '../App'
import Navbar from '../components/Navbar'
import { AuthProvider } from '../context/Auth'
import { PreferencesProvider } from '../context/Preferences'
import SignIn from '../pages/SignIn'
import { AsStaff } from './asStaff'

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

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})

function renderAt(path, page) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <PreferencesProvider>
        <AuthProvider>{page}</AuthProvider>
      </PreferencesProvider>
    </MemoryRouter>,
  )
}
const renderAdmin = (path, roles) =>
  renderAt(
    path,
    <AsStaff roles={roles}>
      <AdminWorkspace />
    </AsStaff>,
  )

// A visit to the admin preview as it is kept in the browser.
const storeAdminVisit = () =>
  sessionStorage.setItem(
    'nqobizitha-demo-session-v1',
    JSON.stringify({ id: 'admin-preview', expiresAt: Date.now() + 60 * 60 * 1000 }),
  )

function addEvent(fields) {
  fireEvent.click(screen.getByRole('button', { name: 'Add an event' }))
  const editor = screen.getByRole('dialog', { name: 'Add an event' })
  for (const [label, value] of Object.entries(fields)) {
    fireEvent.change(within(editor).getByLabelText(label), { target: { value } })
  }
  fireEvent.click(within(editor).getByRole('button', { name: 'Save draft' }))
}

const practiceEvent = {
  'Event name': 'Practice event',
  'When is it?': 'Once a year',
  'Date (optional)': '2099-01-01',
  'Where?': 'Pongola',
  'What happens?': 'A made-up event for this test.',
}
const openSection = name =>
  fireEvent.click(
    within(screen.getByRole('navigation', { name: 'Workspace sections' })).getByRole('link', {
      name,
    }),
  )

function openEditor() {
  fireEvent.click(screen.getByRole('button', { name: 'Add a campaign' }))
  return screen.getByRole('dialog', { name: 'Add a campaign' })
}

describe('admin preview', () => {
  it('says on every section that it is a local preview', () => {
    renderAdmin('/admin/campaigns')
    expect(screen.getByText('Local preview only.')).toBeInTheDocument()
    expect(screen.getByText(/Not secure\. Data stays in this browser\./)).toBeInTheDocument()
  })

  it('puts focus on the first empty field when a draft is saved too early', () => {
    renderAdmin('/admin/campaigns')
    const editor = openEditor()
    const name = within(editor).getByRole('textbox', { name: 'Campaign name' })
    expect(name).toHaveFocus()

    fireEvent.click(within(editor).getByRole('button', { name: 'Save draft' }))
    expect(name).toHaveFocus()
    expect(name).toHaveAttribute('aria-invalid', 'true')
    expect(name).toHaveAccessibleDescription('Please fill this in.')
  })

  it('turns away a photo address that is not https:// or /images/', () => {
    renderAdmin('/admin/campaigns')
    const editor = openEditor()
    fireEvent.change(within(editor).getByRole('textbox', { name: 'Campaign name' }), {
      target: { value: 'Winter blankets' },
    })
    fireEvent.change(within(editor).getByRole('textbox', { name: 'What is it about?' }), {
      target: { value: 'Blankets for older people before winter.' },
    })
    const photo = within(editor).getByRole('textbox', { name: 'Photo (optional)' })
    fireEvent.change(photo, { target: { value: 'javascript:alert(1)' } })

    fireEvent.click(within(editor).getByRole('button', { name: 'Save draft' }))
    expect(photo).toHaveFocus()
    expect(photo).toHaveAccessibleDescription(
      expect.stringContaining('The address needs to start with https:// or /images/.'),
    )
    const stored = localStorage.getItem(ADMIN_STORAGE_KEY) ?? ''
    expect(stored).not.toContain('Winter blankets')
    expect(stored).not.toContain('javascript:')
  })

  it('keeps a saved draft in this browser and says the website has not changed', () => {
    renderAdmin('/admin/campaigns')
    const editor = openEditor()
    fireEvent.change(within(editor).getByRole('textbox', { name: 'Campaign name' }), {
      target: { value: 'Winter blankets' },
    })
    fireEvent.change(within(editor).getByRole('textbox', { name: 'What is it about?' }), {
      target: { value: 'Blankets for older people before winter.' },
    })
    fireEvent.click(within(editor).getByRole('button', { name: 'Save draft' }))

    expect(
      screen.getByText('Draft saved in this browser. The website hasn’t changed.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(localStorage.getItem(ADMIN_STORAGE_KEY)).toContain('Winter blankets')
  })
})

describe('looking after the website', () => {
  it('groups every section on the overview: the website, the awards and keeping track', () => {
    renderAdmin('/admin')
    for (const group of ['The website', 'The awards', 'Keeping track']) {
      expect(screen.getByRole('heading', { name: group, level: 2 })).toBeInTheDocument()
    }
    for (const section of ['Events', 'Our work', 'Award categories', 'Activity log']) {
      expect(
        within(screen.getByRole('navigation', { name: 'Workspace sections' })).getByRole('link', {
          name: section,
        }),
      ).toBeInTheDocument()
    }
  })

  it('makes the row just saved easy to find, and logs what was done', () => {
    renderAdmin('/admin/events')
    addEvent(practiceEvent)
    // Only the row just saved glows.
    const glowing = document.querySelectorAll('.just-changed')
    expect(glowing).toHaveLength(1)
    expect(glowing[0]).toHaveTextContent('Practice event')

    openSection('Activity log')
    expect(screen.getByRole('heading', { name: 'Activity log', level: 1 })).toBeInTheDocument()
    const log = screen.getByRole('region', { name: 'What has happened' })
    expect(within(log).getByText('Added an event').closest('p')).toHaveTextContent(
      'Added an event: Practice event',
    )
    expect(within(log).getByText(/^Events ·/)).toBeInTheDocument()
  })

  it('lists an event with a date under Coming up on the overview', () => {
    renderAdmin('/admin/events')
    addEvent(practiceEvent)
    openSection('Overview')
    const comingUp = screen.getByRole('region', { name: 'Coming up' })
    expect(within(comingUp).getByText('Practice event')).toBeInTheDocument()
  })

  it('turns away an email address or phone number it cannot use', () => {
    renderAdmin('/admin/foundation')
    fireEvent.click(screen.getByRole('button', { name: /^Edit / }))
    const editor = screen.getByRole('dialog')
    const email = within(editor).getByLabelText('Public email address (optional)')
    fireEvent.change(email, { target: { value: 'info@' } })
    fireEvent.change(within(editor).getByLabelText('Public phone number (optional)'), {
      target: { value: 'call us' },
    })
    fireEvent.click(within(editor).getByRole('button', { name: 'Save draft' }))
    expect(email).toHaveFocus()
    expect(email).toHaveAccessibleDescription(
      expect.stringContaining('Enter an email address, like info@example.org.'),
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})

describe('builds without the admin preview', () => {
  // Tests run like a normal build, with VITE_ENABLE_ADMIN_PREVIEW unset.
  it('doesn’t offer it on the sign-in page', () => {
    renderAt('/sign-in', <SignIn />)
    expect(screen.getByRole('button', { name: 'Continue as a guest' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Open the admin preview' })).not.toBeInTheDocument()
  })

  it('ignores an admin visit left in the browser', () => {
    storeAdminVisit()
    renderAt('/', <Navbar />)
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
  })

  it('sends /admin to the homepage', async () => {
    storeAdminVisit()
    renderAt('/admin/events', <App />)
    expect(
      await screen.findByRole(
        'heading',
        { name: 'One Bread Can Feed a Community.', level: 1 },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText('Local preview only.')).not.toBeInTheDocument()
  })
})
