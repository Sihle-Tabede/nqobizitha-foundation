import { useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { useDemoAuth } from '../context/DemoAuth'

export default function SignUp() {
  const navigate = useNavigate()
  const { user, startMemberDemo, signOut, storageMessage } = useDemoAuth()

  function enterAsGuest() {
    startMemberDemo()
    navigate('/account', { replace: true })
  }

  return (
    <AuthShell
      title="Join us"
      user={user}
      onEnter={enterAsGuest}
      onSignOut={signOut}
      storageMessage={storageMessage}
      otherPage={{ question: 'Been here before?', to: '/sign-in', label: 'Sign in' }}
    />
  )
}
