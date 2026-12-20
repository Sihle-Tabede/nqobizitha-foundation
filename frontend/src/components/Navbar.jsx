import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Logo from './Logo'
import {
  AccountIcon,
  ButtonLink,
  Checkbox,
  CloseIcon,
  GoIcon,
  HelpIcon,
  Icon,
  LowDataIcon,
  MenuIcon,
  PlaceIcon,
} from './ui'
import { usePreferences } from '../context/Preferences'
import { useAuth } from '../context/Auth'
import { mainLinks, moreLinks } from '../data/navigation'
import { site } from '../data/site'
import { ADMIN_PREVIEW_ENABLED } from '../lib/adminPreview'
import { isStaff } from '../lib/roles'

const barItem =
  'inline-flex min-h-11 items-center gap-2 px-3 font-bold transition-colors duration-fast'
const barItemQuiet = `${barItem} text-ink-inverse-muted hover:bg-primary-900 hover:text-ink-inverse`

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
    <header className="site-header">
      <span className="sr-only" role="status" aria-live="polite">
        {storageWarning}
      </span>

      {/* The quieter things, on wide screens only. Phones have them in the menu. */}
      <div className="site-header-bar on-dark hidden bg-primary-950 text-sm lg:block">
        <div className="container-shell flex h-11 items-center justify-between">
          <p className="inline-flex items-center gap-2 text-ink-inverse-muted">
            <Icon icon={PlaceIcon} className="text-accent" />
            {site.locationDisplay}
          </p>
          <div className="-mr-3 flex items-center">
            <Link to="/request-assistance" className={barItemQuiet}>
              <Icon icon={HelpIcon} />
              Ask for help
            </Link>
            <button
              type="button"
              aria-pressed={lowData}
              onClick={() => setLowData(!lowData)}
              title="Low-data mode hides photos to save your data"
              className={lowData ? `${barItem} bg-accent text-primary-950` : barItemQuiet}
            >
              <Icon icon={LowDataIcon} />
              Low data
            </button>
            <Link to={account.to} className={barItemQuiet}>
              <Icon icon={AccountIcon} />
              {account.label}
            </Link>
          </div>
        </div>
      </div>

      <div className="border-b border-border bg-surface">
        <div className="container-shell flex h-[4.5rem] items-center justify-between gap-4 lg:h-20">
          <Link to="/" className="shrink-0 rounded-sm">
            <Logo />
            <span className="sr-only">, home</span>
          </Link>

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center">
              {mainLinks.map(link => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    aria-current={currentState(link, pathname)}
                    className="nav-link rounded-sm"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <ButtonLink to="/get-involved" size="sm" className="hidden shrink-0 lg:inline-flex">
            Get involved
          </ButtonLink>

          <button
            ref={menuButton}
            type="button"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen(value => !value)}
            className="btn btn-sm btn-secondary shrink-0 lg:hidden"
          >
            <Icon icon={open ? CloseIcon : MenuIcon} />
            {open ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>

      <div
        id="site-menu"
        hidden={!open}
        className="drop-in max-h-[calc(100dvh-4.5rem)] overflow-y-auto bg-surface pb-8 shadow-soft lg:hidden"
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
                    className={`flex min-h-14 items-center justify-between gap-4 font-display text-2xl font-bold ${
                      current ? 'text-accent-700' : 'text-ink'
                    }`}
                  >
                    {link.label}
                    <Icon
                      icon={GoIcon}
                      className={current ? 'text-accent-700' : 'text-ink-muted'}
                    />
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
