import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import ErrorBoundary, { PageErrorBoundary } from '../components/ErrorBoundary'
import ButtonLink from '../components/ui/ButtonLink'
import { FacebookIcon, InstagramIcon, WhatsAppIcon, XIcon } from '../components/ui/icons'
import NewTabLink, { brandIcon } from '../components/ui/NewTabLink'
import ShareBar from '../components/ui/ShareBar'
import StatusBanner from '../components/ui/StatusBanner'
import NotFound from '../pages/NotFound'

describe('Phase 4 component checks', () => {
  it('renders the preview-only awards status', () => {
    render(<StatusBanner />)
    expect(screen.getByRole('note')).toHaveTextContent('Preview only')
  })

  it('provides a safe 404 page', () => {
    render(
      <MemoryRouter>
        <NotFound />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: /can’t find that page/i })).toBeInTheDocument()
  })

  it('renders a top-level error fallback instead of an exception', () => {
    function Broken() {
      throw new Error('test failure')
    }
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('This page didn’t open')
  })

  it('has no detectable automatic accessibility violations on the status banner', async () => {
    const { container } = render(<StatusBanner />)
    expect(await axe(container)).toHaveNoViolations()
  })

  it('offers to try again, or to go home, when the whole site fails', () => {
    function Broken() {
      throw new Error('test failure')
    }
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to the homepage' })).toHaveAttribute('href', '/')
  })
})

describe('a page that fails to open', () => {
  function Broken({ message }) {
    throw new TypeError(message)
  }

  it('says the download failed when the connection dropped, and keeps a way out', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <PageErrorBoundary resetKey="/awards">
        <Broken message="Failed to fetch dynamically imported module: /assets/Awards.js" />
      </PageErrorBoundary>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('This page didn’t finish downloading')
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to the homepage' })).toHaveAttribute('href', '/')
  })

  it('owns up when the fault is ours', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <PageErrorBoundary resetKey="/awards">
        <Broken message="x is undefined" />
      </PageErrorBoundary>,
    )
    expect(screen.getByRole('heading', { name: 'This page didn’t open' })).toBeInTheDocument()
  })

  it('clears the message when someone goes to another page', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { rerender } = render(
      <PageErrorBoundary resetKey="/awards">
        <Broken message="x is undefined" />
      </PageErrorBoundary>,
    )
    rerender(
      <PageErrorBoundary resetKey="/contact">
        <p>Contact page</p>
      </PageErrorBoundary>,
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('Contact page')).toBeInTheDocument()
  })
})

describe('share bar', () => {
  const useClipboard = writeText =>
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })

  it('says when the link was copied', async () => {
    useClipboard(vi.fn().mockResolvedValue(undefined))
    render(<ShareBar title="The awards" url="https://example.org/awards" />)
    fireEvent.click(screen.getByRole('button', { name: 'Copy link' }))
    expect(await screen.findByRole('button', { name: 'Link copied' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Link copied.')
  })

  it('says what to do instead when the browser blocks copying', async () => {
    useClipboard(vi.fn().mockRejectedValue(new Error('blocked')))
    render(<ShareBar title="The awards" url="https://example.org/awards" />)
    fireEvent.click(screen.getByRole('button', { name: 'Copy link' }))
    expect(await screen.findByText(/Copy it from the address bar/)).toBeVisible()
  })
})

describe('links to other websites', () => {
  it('knows the brands it has a mark for, and nothing else', () => {
    expect(brandIcon('https://www.facebook.com/somewhere/')).toBe(FacebookIcon)
    expect(brandIcon('https://web.facebook.com/somewhere/')).toBe(FacebookIcon)
    expect(brandIcon('https://www.instagram.com/someone/')).toBe(InstagramIcon)
    expect(brandIcon('https://wa.me/?text=hello')).toBe(WhatsAppIcon)
    expect(brandIcon('https://twitter.com/intent/tweet')).toBe(XIcon)
    expect(brandIcon('https://x.com/someone')).toBe(XIcon)
    expect(brandIcon('https://notfacebook.com/')).toBeNull()
    expect(brandIcon('https://example.org/')).toBeNull()
    expect(brandIcon('not a web address')).toBeNull()
  })

  it('opens in a new tab, says so, and shows the brand and the arrow only to sighted people', () => {
    render(
      <ButtonLink href="https://www.facebook.com/somewhere/">Follow us on Facebook</ButtonLink>,
    )
    const link = screen.getByRole('link', { name: 'Follow us on Facebook(opens in a new tab)' })
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    const icons = link.querySelectorAll('svg')
    expect(icons).toHaveLength(2)
    icons.forEach(icon => expect(icon).toHaveAttribute('aria-hidden', 'true'))
  })

  it('shows no icons on a link inside a sentence', () => {
    render(
      <p>
        Photo by{' '}
        <NewTabLink href="https://www.facebook.com/somewhere/" inline>
          a photographer
        </NewTabLink>
      </p>,
    )
    const link = screen.getByRole('link', { name: 'a photographer(opens in a new tab)' })
    expect(link.querySelector('svg')).toBeNull()
  })
})

describe('notices', () => {
  it('can be closed when they are only a passing message', () => {
    const dismiss = vi.fn()
    render(
      <StatusBanner tone="success" onDismiss={dismiss}>
        Draft saved.
      </StatusBanner>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss this message' }))
    expect(dismiss).toHaveBeenCalledOnce()
  })
})
