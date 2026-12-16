import { useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { useDemoAuth } from '../context/DemoAuth'

// Where to go back to after signing in: only pages that sent people here, never another site.
function safeRedirect(from, role) {
  if (
    typeof from !== 'string' ||
    !from.startsWith('/') ||
    from.startsWith('//') ||
    from.includes('\\')
  )
    return null
  if (role === 'admin') return from === '/admin' || from.startsWith('/admin/') ? from : null
  if (from.startsWith('/awards/nominate')) return from
  if (role === 'member' && from === '/account') return from
  return null
}

export default function SignIn() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, signIn, startAdminPreview, signOut, storageMessage } = useDemoAuth()

  function go(role, fallback) {
    navigate(safeRedirect(location.state?.from, role) || fallback, { replace: true, state: null })
  }

  function enterAsGuest() {
    const result = signIn()
    go(result.role, '/account')
  }

  function openAdmin() {
    const result = startAdminPreview()
    if (result.ok) go(result.role, '/admin')
  }

  return (
    <AuthShell
      title="Sign in"
      user={user}
      onEnter={enterAsGuest}
      onOpenAdmin={openAdmin}
      onSignOut={signOut}
      storageMessage={storageMessage}
      otherPage={{ question: 'Don’t have an account?', to: '/sign-up', label: 'Join us' }}
    />
  )
}
