import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Logo from './Logo'
import { AccountIcon, ButtonLink, Checkbox, CloseIcon, Icon, LowDataIcon, MenuIcon } from './ui'
import { usePreferences } from '../context/Preferences'
import { useAuth } from '../context/Auth'
import { mainLinks, moreLinks } from '../data/navigation'
import { ADMIN_PREVIEW_ENABLED } from '../lib/adminPreview'
import { isStaff } from '../lib/roles'

function currentState(link, pathname) {
  if (link.to === pathname) return 'page'
  return link.section.includes(pathname) ? 'true' : undefined
}

export default function Navbar() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const { lowData, setLowData, storageWarning } = usePreferences()
  const [open, setOpen] = useState(false)
  const menuButton = useRef(null)

  // Staff go to the admin when this build has it. Everyone else signed in goes to their account.
  const account = !user
    ? { to: '/sign-in', label: 'Sign in' }
    : ADMIN_PREVIEW_ENABLED && isStaff(user)
      ? { to: '/admin', label: 'Admin' }
      : { to: '/account', label: 'Account' }

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return undefined
    const closeOnEscape = event => {
      if (event.key !== 'Escape') return
      setOpen(false)
      menuButton.current?.focus()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [open])

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-surface">
      <span className="sr-only" role="status" aria-live="polite">
        {storageWarning}
      </span>

      <div className="container-shell flex h-[4.5rem] items-center gap-4">
        <Link to="/" className="rounded-sm">
          <Logo />
          <span className="sr-only">, home</span>
        </Link>

        <nav aria-label="Main" className="ml-auto hidden h-full lg:block">
          <ul className="flex h-full items-stretch">
            {mainLinks.map(link => {
              const current = currentState(link, pathname)
              return (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    aria-current={current}
                    className={`flex h-full items-center border-b-4 border-t-4 border-t-transparent px-2.5 font-bold transition-colors duration-fast hover:text-accent-700 xl:px-3.5 ${
                      current
                        ? 'border-b-accent-600 text-primary-700'
                        : 'border-b-transparent text-ink'
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="hidden items-center gap-1 lg:flex">
          <button
            type="button"
            aria-pressed={lowData}
            onClick={() => setLowData(!lowData)}
            title="Low-data mode hides photos to save your data"
            className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-sm px-2.5 text-sm font-bold transition-colors duration-fast ${
              lowData
                ? 'bg-primary-700 text-ink-inverse hover:bg-primary-950'
                : 'text-ink-muted hover:bg-primary-50 hover:text-ink'
            }`}
          >
            <Icon icon={LowDataIcon} />
            <span className="sr-only xl:not-sr-only">Low data</span>
          </button>
          <Link
            to={account.to}
            className="inline-flex min-h-11 items-center gap-2 rounded-sm px-2.5 text-sm font-bold text-ink-muted hover:bg-primary-50 hover:text-ink"
          >
            {/* Shown only on wide screens: below 1280 px the row has no room for it. */}
            <Icon icon={AccountIcon} className="hidden xl:block" />
            {account.label}
          </Link>
          <ButtonLink to="/get-involved" size="sm" className="ml-2">
            Get involved
          </ButtonLink>
        </div>

        <button
          ref={menuButton}
          type="button"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen(value => !value)}
          className="btn btn-sm btn-secondary ml-auto lg:hidden"
        >
          <Icon icon={open ? CloseIcon : MenuIcon} />
          {open ? 'Close' : 'Menu'}
        </button>
      </div>

      <div
        id="site-menu"
        hidden={!open}
        className="drop-in max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-border bg-surface pb-8 shadow-soft lg:hidden"
      >
        <nav aria-label="Menu" className="container-shell">
          <ul className="divide-y divide-border">
            {mainLinks.map(link => {
              const current = currentState(link, pathname)
              return (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    onClick={() => setOpen(false)}
                    aria-current={current}
                    className={`flex min-h-[3.25rem] items-center text-lg font-bold ${
                      current
                        ? 'text-accent-700 underline decoration-2 underline-offset-8'
                        : 'text-ink'
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              )
            })}
          </ul>
          <ButtonLink to="/get-involved" fullWidth className="mt-5" onClick={() => setOpen(false)}>
            Get involved
          </ButtonLink>
          <ul className="mt-5 grid grid-cols-2 gap-x-6">
            {moreLinks.map(link => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  onClick={() => setOpen(false)}
                  aria-current={pathname === link.to ? 'page' : undefined}
                  className="flex min-h-11 items-center text-primary-700 underline decoration-border decoration-2 underline-offset-4"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="container-shell mt-5">
          <Checkbox
            id="site-menu-low-data"
            label="Low-data mode"
            description="Hides photos to save your data"
            checked={lowData}
            onChange={event => setLowData(event.target.checked)}
          />
          <Link
            to={account.to}
            onClick={() => setOpen(false)}
            className="mt-3 inline-flex min-h-11 items-center gap-2 font-bold text-primary-700"
          >
            <Icon icon={AccountIcon} />
            {account.label}
          </Link>
        </div>
      </div>
    </header>
  )
}
