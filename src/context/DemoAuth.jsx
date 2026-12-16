import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { uiStrings } from '../content/ui-strings'
import { recordActivity } from '../lib/activityLog'
import { ADMIN_PREVIEW_ENABLED } from '../lib/adminPreview'
import { readStorage, removeStorage, writeStorage } from '../lib/storage'

/*
 * Nobody has a real account yet. There are two ways to look around, and neither asks
 * for a name, an email or a password:
 * - a guest, who can try nominating and voting;
 * - the administrator, who looks after the website in the admin preview. Only builds that
 *   include the preview accept this one (src/lib/adminPreview.js), and nothing protects it.
 */
const NEW_MEMBER = Object.freeze({
  id: 'signup-demo',
  email: 'demo-member@example.invalid',
  role: 'member',
  name: 'Guest',
})
// Builds without the admin preview don't know this visitor at all.
const ADMINISTRATOR = ADMIN_PREVIEW_ENABLED
  ? Object.freeze({ id: 'admin-preview', role: 'admin', name: 'Administrator' })
  : null
const identities = ADMIN_PREVIEW_ENABLED ? [NEW_MEMBER, ADMINISTRATOR] : [NEW_MEMBER]

const SESSION_KEY = 'nqobizitha-demo-session-v1'
const SESSION_DURATION_MS = 2 * 60 * 60 * 1000
const IDLE_TIMEOUT_MS = 30 * 60 * 1000
const DemoAuthContext = createContext(null)

function readSession() {
  const result = readStorage(SESSION_KEY, {
    area: 'session',
    fallback: null,
    validate: saved =>
      identities.some(identity => identity.id === saved?.id) && typeof saved.expiresAt === 'number',
  })
  const saved = result.value
  if (!saved) return null
  if (saved.expiresAt <= Date.now()) {
    removeStorage(SESSION_KEY, { area: 'session' })
    return null
  }
  return { user: identities.find(identity => identity.id === saved.id), expiresAt: saved.expiresAt }
}

export function DemoAuthProvider({ children }) {
  const [session, setSession] = useState(readSession)
  const user = session?.user || null
  const [storageMessage, setStorageMessage] = useState('')

  const start = useCallback(identity => {
    // A visit in this browser only. No name, email or password is asked for or stored.
    const expiresAt = Date.now() + SESSION_DURATION_MS
    setSession({ user: identity, expiresAt })
    const result = writeStorage(SESSION_KEY, { id: identity.id, expiresAt }, { area: 'session' })
    setStorageMessage(result.ok ? '' : uiStrings.storage.sessionUnavailable)
    return { ok: true, role: identity.role }
  }, [])
  const startMemberDemo = useCallback(() => start(NEW_MEMBER), [start])
  const signIn = startMemberDemo
  const startAdminPreview = useCallback(() => {
    if (!ADMIN_PREVIEW_ENABLED) return { ok: false, role: null }
    recordActivity({ text: 'Opened the admin preview' })
    return start(ADMINISTRATOR)
  }, [start])

  // `why` goes in the admin's activity log when the visit ends by itself.
  const endVisit = useCallback(
    why => {
      if (ADMIN_PREVIEW_ENABLED && session?.user.role === 'admin') {
        recordActivity({ text: 'Signed out', detail: why })
      }
      const result = removeStorage(SESSION_KEY, { area: 'session' })
      setSession(null)
      setStorageMessage(result.ok ? '' : uiStrings.storage.sessionClearFailed)
    },
    [session],
  )
  const signOut = useCallback(() => endVisit(), [endVisit])

  // Expire even if the tab stays open without a refresh.
  useEffect(() => {
    if (!session) return undefined
    const timeout = window.setTimeout(
      () => endVisit('the two-hour visit ended'),
      Math.max(0, session.expiresAt - Date.now()),
    )
    return () => window.clearTimeout(timeout)
  }, [session, endVisit])

  useEffect(() => {
    if (!session) return undefined
    let idleTimer
    const resetIdleTimer = () => {
      window.clearTimeout(idleTimer)
      idleTimer = window.setTimeout(
        () => endVisit('nothing happened for 30 minutes'),
        IDLE_TIMEOUT_MS,
      )
    }
    const events = ['pointerdown', 'keydown', 'touchstart']
    events.forEach(eventName =>
      window.addEventListener(eventName, resetIdleTimer, { passive: true }),
    )
    resetIdleTimer()
    return () => {
      window.clearTimeout(idleTimer)
      events.forEach(eventName => window.removeEventListener(eventName, resetIdleTimer))
    }
  }, [session, endVisit])

  return (
    <DemoAuthContext.Provider
      value={{ user, signIn, startMemberDemo, startAdminPreview, signOut, storageMessage }}
    >
      {children}
    </DemoAuthContext.Provider>
  )
}

export function useDemoAuth() {
  const context = useContext(DemoAuthContext)
  if (!context) throw new Error('useDemoAuth must be used inside DemoAuthProvider')
  return context
}
