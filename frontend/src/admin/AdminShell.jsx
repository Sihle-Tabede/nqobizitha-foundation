import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import {
  BackIcon,
  Button,
  CloseIcon,
  Icon,
  MenuIcon,
  SignOutIcon,
  StatusBanner,
} from '../components/ui'
import { useAuth } from '../context/Auth'
import { site } from '../data/site'
import { pathFor, sections } from './sections'

/**
 * The frame around every section of the admin: the menu, the bar with the section's name, the
 * banner (if any), the notice about what was just done, then the section itself.
 * @param {{section: string, groups: Array<{title?: string, keys: string[]}>, notice?: string, onNoticeDone: () => void, banner?: React.ReactNode, children: React.ReactNode}} props
 */
export default function AdminShell({ section, groups, notice, onNoticeDone, banner, children }) {
  const navigate = useNavigate()
  const { user, signOut } = useAuth()
  const current = sections[section]
  const [menuOpen, setMenuOpen] = useState(false)
  // The first section opened shows at once; after that each one rises into place.
  const [firstSection] = useState(section)
  const [moved, setMoved] = useState(false)
  if (!moved && section !== firstSection) setMoved(true)
  const menuButtonRef = useRef(null)
  const menuRef = useRef(null)
  const mainRef = useRef(null)
  const previousSection = useRef(section)

  useEffect(() => {
    setMenuOpen(false)
    document.title = `${current.label} | Admin | ${site.name}`
    window.scrollTo(0, 0)
    // After choosing a section, start reading from the top of it.
    if (previousSection.current !== section) mainRef.current?.focus({ preventScroll: true })
    previousSection.current = section
  }, [section, current.label])

  function closeMenu() {
    setMenuOpen(false)
    // The rest of the page is inert while the menu is open, so wait a frame before focusing.
    requestAnimationFrame(() => menuButtonRef.current?.focus())
  }

  useEffect(() => {
    if (!menuOpen) return undefined
    // The menu turns visible at once when it opens (see its classes), so focus can move into it.
    const frame = requestAnimationFrame(() => menuRef.current?.querySelector('nav a')?.focus())
    const onKeyDown = event => {
      if (event.key === 'Escape') closeMenu()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  function signOutNow() {
    signOut()
    navigate('/sign-in', { replace: true })
  }

  return (
    <div className="min-h-screen bg-background text-ink lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <a className="skip-link" href="#admin-main">
        Skip to the workspace
      </a>

      {menuOpen && (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          className="fade-in fixed inset-0 z-40 bg-primary-950/80 lg:hidden"
          onClick={closeMenu}
        />
      )}

      <aside
        id="admin-menu"
        ref={menuRef}
        aria-label="Workspace"
        className={`on-dark fixed inset-y-0 left-0 z-50 flex w-80 max-w-[85vw] flex-col overflow-y-auto bg-primary-950 motion-reduce:transition-none lg:visible lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:w-auto lg:max-w-none lg:translate-x-0 ${
          menuOpen
            ? 'visible translate-x-0 [transition:transform_250ms_ease,visibility_0s]'
            : 'invisible -translate-x-full [transition:transform_250ms_ease,visibility_0s_linear_250ms]'
        }`}
      >
        <div className="flex min-h-[4.5rem] shrink-0 items-center justify-between gap-3 border-b border-border-inverse px-5">
          <Link to="/admin" className="flex items-center gap-3 rounded-sm" onClick={closeMenu}>
            <Logo onDark subtitle="Foundation admin" />
          </Link>
          <button
            type="button"
            aria-label="Close the menu"
            onClick={closeMenu}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-sm border border-border-inverse text-ink-inverse hover:bg-primary-900 lg:hidden"
          >
            <Icon icon={CloseIcon} size="lg" />
          </button>
        </div>

        <nav aria-label="Workspace sections" className="grid gap-4 p-3">
          {groups.map(group => (
            <div key={group.keys[0]}>
              {group.title && (
                <p
                  id={`admin-menu-${group.keys[0]}`}
                  className="px-3 pb-1 text-sm font-bold text-ink-inverse-muted"
                >
                  {group.title}
                </p>
              )}
              <ul
                className="grid gap-1"
                aria-labelledby={group.title ? `admin-menu-${group.keys[0]}` : undefined}
              >
                {group.keys.map(key => {
                  const isCurrent = key === section
                  return (
                    <li key={key}>
                      <Link
                        to={pathFor(key)}
                        onClick={() => setMenuOpen(false)}
                        aria-current={isCurrent ? 'page' : undefined}
                        className={`flex min-h-11 items-center gap-3 rounded-r-sm border-l-4 px-3 font-bold transition-colors duration-fast ${
                          isCurrent
                            ? 'border-accent bg-primary-900 text-ink-inverse'
                            : 'border-transparent text-ink-inverse-muted hover:bg-primary-900 hover:text-ink-inverse'
                        }`}
                      >
                        <Icon icon={sections[key].icon} size="lg" />
                        {sections[key].label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="mt-auto grid gap-1 border-t border-border-inverse p-3">
          <Link
            to="/"
            className="flex min-h-11 items-center gap-3 rounded-sm px-4 font-bold text-ink-inverse-muted hover:bg-primary-900 hover:text-ink-inverse"
          >
            <Icon icon={BackIcon} size="lg" />
            Back to the website
          </Link>
          <button
            type="button"
            onClick={signOutNow}
            className="flex min-h-11 items-center gap-3 rounded-sm px-4 text-left font-bold text-ink-inverse-muted hover:bg-primary-900 hover:text-ink-inverse sm:hidden"
          >
            <Icon icon={SignOutIcon} size="lg" />
            Sign out
          </button>
        </div>
      </aside>

      <div inert={menuOpen || undefined} className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex min-h-[4.5rem] items-center gap-4 border-b border-border bg-surface px-5 lg:px-10">
          <button
            ref={menuButtonRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="admin-menu"
            onClick={() => setMenuOpen(true)}
            className="btn btn-sm btn-secondary lg:hidden"
          >
            <Icon icon={MenuIcon} />
            Menu
          </button>
          <h1 className="min-w-0 truncate text-2xl">{current.label}</h1>
          <div className="ml-auto hidden items-center gap-4 sm:flex">
            {user?.name && (
              <span className="hidden text-sm text-ink-muted md:inline">
                Signed in as {user.name}
              </span>
            )}
            <Button variant="secondary" size="sm" onClick={signOutNow}>
              <Icon icon={SignOutIcon} />
              Sign out
            </Button>
          </div>
        </header>

        <main
          id="admin-main"
          ref={mainRef}
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:py-10 lg:px-10"
        >
          {banner}
          <div role="status">
            {notice && (
              <StatusBanner
                key={notice}
                tone="success"
                className="rise-in mb-8"
                onDismiss={onNoticeDone}
              >
                {notice}
              </StatusBanner>
            )}
          </div>
          <div key={section} className={moved ? 'page-enter' : undefined}>
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
