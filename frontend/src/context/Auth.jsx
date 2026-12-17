import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { uiStrings } from '../content/ui-strings'
import { recordActivity } from '../lib/activityLog'
import { ADMIN_PREVIEW_ENABLED } from '../lib/adminPreview'
import { ACCOUNTS_OPEN } from '../lib/accountsOpen'
import { isStaff } from '../lib/roles'
import { readStorage, removeStorage, writeStorage } from '../lib/storage'

/*
 * Who is signed in. There are two ways this works, chosen when the site is built:
 *
 * Accounts closed (VITE_API_BASE_URL empty, every build today). Nobody has an account.
 * Visitors can look around as a guest, and builds with the admin preview
 * (src/lib/adminPreview.js) let anyone open it with no password. Neither asks for a name,
 * an email or a password, and neither protects anything.
 *
 * Accounts open (VITE_API_BASE_URL set). People sign in with an email address and a
 * password, and staff with a code from an authenticator app as well. The API keeps the
 * session in a cookie scripts can't read; this file only remembers who it said is signed in.
 *
 * Either way, what the website shows or hides is not protection. The server checks
 * every request (docs/api-contract.md).
 */

// Exported for tests, which can stand in for someone signed in.
export const AuthContext = createContext(null)
const STAFF_IDLE_MS = 30 * 60 * 1000
const RECHECK_AFTER_MS = 60 * 1000

function logStaff(user, text, detail) {
  if (ADMIN_PREVIEW_ENABLED && isStaff(user)) recordActivity({ text, detail })
}

/** Signs staff out after 30 minutes without a click, a tap or a key press. */
function useStaffIdleTimeout(user, onIdle) {
  useEffect(() => {
    if (!isStaff(user)) return undefined
    let timer
    const restart = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(onIdle, STAFF_IDLE_MS)
    }
    const events = ['pointerdown', 'keydown', 'touchstart']
    events.forEach(name => window.addEventListener(name, restart, { passive: true }))
    restart()
    return () => {
      window.clearTimeout(timer)
      events.forEach(name => window.removeEventListener(name, restart))
    }
  }, [user, onIdle])
}

/* ---------- Accounts closed: a guest visit, and the admin preview ---------- */

const GUEST = Object.freeze({ id: 'signup-demo', name: 'Guest', roles: ['member'], guest: true })
// Builds without the admin preview don't know this visitor at all.
const ADMINISTRATOR = ADMIN_PREVIEW_ENABLED
  ? Object.freeze({
      id: 'admin-preview',
      name: 'Administrator',
      roles: ['administrator'],
      preview: true,
    })
  : null
const identities = ADMIN_PREVIEW_ENABLED ? [GUEST, ADMINISTRATOR] : [GUEST]

const SESSION_KEY = 'nqobizitha-demo-session-v1'
const VISIT_MS = 2 * 60 * 60 * 1000
const GUEST_IDLE_MS = 30 * 60 * 1000

function readVisit() {
  const { value: saved } = readStorage(SESSION_KEY, {
    area: 'session',
    fallback: null,
    validate: value =>
      identities.some(identity => identity.id === value?.id) && typeof value.expiresAt === 'number',
  })
  if (!saved) return null
  if (saved.expiresAt <= Date.now()) {
    removeStorage(SESSION_KEY, { area: 'session' })
    return null
  }
  return { user: identities.find(identity => identity.id === saved.id), expiresAt: saved.expiresAt }
}

function VisitProvider({ children }) {
  const [visit, setVisit] = useState(readVisit)
  const user = visit?.user || null
  const [storageMessage, setStorageMessage] = useState('')

  const start = useCallback(identity => {
    // A visit in this browser only. No name, email or password is asked for or stored.
    const expiresAt = Date.now() + VISIT_MS
    setVisit({ user: identity, expiresAt })
    const result = writeStorage(SESSION_KEY, { id: identity.id, expiresAt }, { area: 'session' })
    setStorageMessage(result.ok ? '' : uiStrings.storage.sessionUnavailable)
    return { ok: true, user: identity }
  }, [])
  const startGuestVisit = useCallback(() => start(GUEST), [start])
  const startAdminPreview = useCallback(() => {
    if (!ADMIN_PREVIEW_ENABLED) return { ok: false, user: null }
    recordActivity({ text: 'Opened the admin preview' })
    return start(ADMINISTRATOR)
  }, [start])

  // `why` goes in the admin's activity log when the visit ends by itself.
  const endVisit = useCallback(
    why => {
      logStaff(visit?.user, 'Signed out', why)
      const result = removeStorage(SESSION_KEY, { area: 'session' })
      setVisit(null)
      setStorageMessage(result.ok ? '' : uiStrings.storage.sessionClearFailed)
    },
    [visit],
  )
  const signOut = useCallback(async () => endVisit(), [endVisit])

  // Ends even if the tab stays open without a refresh.
  useEffect(() => {
    if (!visit) return undefined
    const timeout = window.setTimeout(
      () => endVisit('the two-hour visit ended'),
      Math.max(0, visit.expiresAt - Date.now()),
    )
    return () => window.clearTimeout(timeout)
  }, [visit, endVisit])

  useEffect(() => {
    if (!visit) return undefined
    let idleTimer
    const restart = () => {
      window.clearTimeout(idleTimer)
      idleTimer = window.setTimeout(
        () => endVisit('nothing happened for 30 minutes'),
        GUEST_IDLE_MS,
      )
    }
    const events = ['pointerdown', 'keydown', 'touchstart']
    events.forEach(name => window.addEventListener(name, restart, { passive: true }))
    restart()
    return () => {
      window.clearTimeout(idleTimer)
      events.forEach(name => window.removeEventListener(name, restart))
    }
  }, [visit, endVisit])

  return (
    <AuthContext.Provider
      value={{
        accountsOpen: false,
        status: 'ready',
        user,
        endedBecause: '',
        storageMessage,
        startGuestVisit,
        startAdminPreview,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

/* ---------- Accounts open: real sign-in through the API ---------- */

// The code that talks to the API arrives with the first request, so builds with accounts
// closed leave it out altogether (see src/lib/accountsOpen.js).
const loadAccounts = () => import('../lib/accounts')

function AccountProvider({ children }) {
  // `status` is 'loading' until the API has said whether someone is signed in.
  const [state, setState] = useState({ status: 'loading', user: null, endedBecause: '' })
  const [unreachable, setUnreachable] = useState(false)
  const lastCheck = useRef(0)

  const refresh = useCallback(async () => {
    lastCheck.current = Date.now()
    try {
      const session = await (await loadAccounts()).getSession()
      setUnreachable(false)
      setState(previous => ({
        status: 'ready',
        user: session.user ?? null,
        // Signed in a moment ago and not any more: the session ran out.
        endedBecause:
          !session.user && (previous.user || session.expired) ? 'expired' : previous.endedBecause,
      }))
    } catch {
      setUnreachable(true)
      setState(previous => ({ ...previous, status: 'ready' }))
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  // Any request that finds the session gone signs the website out too.
  useEffect(() => {
    let stop = () => {}
    let stopped = false
    import('../lib/api').then(({ onSignedOutByServer }) => {
      if (stopped) return
      stop = onSignedOutByServer(() =>
        setState(previous =>
          previous.user ? { status: 'ready', user: null, endedBecause: 'expired' } : previous,
        ),
      )
    })
    return () => {
      stopped = true
      stop()
    }
  }, [])

  // Coming back to the tab after a while: check the session hasn't ended meanwhile.
  useEffect(() => {
    const onVisible = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastCheck.current > RECHECK_AFTER_MS
      )
        refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refresh])

  /** Pages call this once the API has signed someone in. */
  const signedIn = useCallback(user => {
    logStaff(user, 'Signed in', user.name)
    setState({ status: 'ready', user, endedBecause: '' })
  }, [])

  /** Pages call this when the API sends back a changed account, such as a new name. */
  const updateUser = useCallback(user => setState(previous => ({ ...previous, user })), [])

  // Ends the session on the server, then forgets it here, even if the server can't be reached.
  const endSession = useCallback(
    async (call, endedBecause = '') => {
      logStaff(
        state.user,
        'Signed out',
        endedBecause === 'idle' ? 'nothing happened for 30 minutes' : undefined,
      )
      let problem = null
      try {
        await call(await loadAccounts())
      } catch (error) {
        problem = error
      }
      setState({ status: 'ready', user: null, endedBecause })
      // A new visitor session, with a new token for the next sign-in.
      refresh()
      return { ok: !problem, problem }
    },
    [state.user, refresh],
  )
  const signOut = useCallback(() => endSession(api => api.signOut()), [endSession])
  const signOutEverywhere = useCallback(
    () => endSession(api => api.signOutEverywhere()),
    [endSession],
  )
  /** After the account is closed: the server has ended every session already. */
  const accountClosed = useCallback(() => {
    setState({ status: 'ready', user: null, endedBecause: 'closed' })
    refresh()
  }, [refresh])

  const signOutIdle = useCallback(() => endSession(api => api.signOut(), 'idle'), [endSession])
  useStaffIdleTimeout(state.user, signOutIdle)

  return (
    <AuthContext.Provider
      value={{
        accountsOpen: true,
        status: state.status,
        user: state.user,
        endedBecause: state.endedBecause,
        unreachable,
        storageMessage: '',
        refresh,
        signedIn,
        updateUser,
        signOut,
        signOutEverywhere,
        accountClosed,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function AuthProvider({ children }) {
  return ACCOUNTS_OPEN ? (
    <AccountProvider>{children}</AccountProvider>
  ) : (
    <VisitProvider>{children}</VisitProvider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
