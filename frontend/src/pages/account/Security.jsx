import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PasswordField, useFormProblems } from '../../components/AccountParts'
import { Button, Card, Dialog } from '../../components/ui'
import { useAuth } from '../../context/Auth'
import { PASSWORD_MIN, checkNewPassword } from '@shared/accountRules.js'
import * as accounts from '../../lib/accounts'

export default function Security() {
  return (
    <div className="grid gap-6">
      <ChangePassword />
      <SignOutEverywhere />
      <CloseAccount />
    </div>
  )
}

const passwordIds = {
  currentPassword: 'account-current-password',
  newPassword: 'account-new-password',
}

function ChangePassword() {
  const [values, setValues] = useState({ currentPassword: '', newPassword: '' })
  const [changed, setChanged] = useState(false)
  const [busy, setBusy] = useState(false)
  const form = useFormProblems(passwordIds)

  function update(name, value) {
    setValues(current => ({ ...current, [name]: value }))
    setChanged(false)
    form.clear(name)
  }

  async function submit(event) {
    event.preventDefault()
    const found = {
      currentPassword: values.currentPassword
        ? ''
        : accounts.fieldMessage('currentPassword', 'missing'),
      newPassword: accounts.fieldMessage('newPassword', checkNewPassword(values.newPassword)),
    }
    if (found.currentPassword || found.newPassword) return form.show(found)
    setBusy(true)
    try {
      await accounts.changePassword(values.currentPassword, values.newPassword)
      setValues({ currentPassword: '', newPassword: '' })
      form.reset()
      setChanged(true)
    } catch (error) {
      form.showError(
        error,
        accounts.fieldProblems(error, Object.keys(passwordIds)),
        'We couldn’t change your password',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card as="section" aria-labelledby="account-password-title">
      <h2 id="account-password-title" className="text-xl">
        Change your password
      </h2>
      <p className="mt-2 text-ink-muted">
        When you change it, we sign you out on your other devices.
      </p>
      <form onSubmit={submit} noValidate className="mt-5">
        {form.summary}
        <div className="grid gap-6">
          <PasswordField
            id={passwordIds.currentPassword}
            label="Current password"
            autoComplete="current-password"
            value={values.currentPassword}
            error={form.errors.currentPassword}
            onChange={event => update('currentPassword', event.target.value)}
          />
          <PasswordField
            id={passwordIds.newPassword}
            label="New password"
            hint={`At least ${PASSWORD_MIN} characters.`}
            autoComplete="new-password"
            value={values.newPassword}
            error={form.errors.newPassword}
            onChange={event => update('newPassword', event.target.value)}
          />
        </div>
        <div className="mt-6">
          <Button type="submit" variant="secondary" disabled={busy}>
            {busy ? 'Changing…' : 'Change my password'}
          </Button>
        </div>
        <p role="status" className="mt-4 font-bold text-success">
          {changed ? 'Your password has changed. We’ve signed you out on your other devices.' : ''}
        </p>
      </form>
    </Card>
  )
}

function SignOutEverywhere() {
  const { signOutEverywhere } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)

  async function leave() {
    setBusy(true)
    await signOutEverywhere()
    navigate('/sign-in', { replace: true })
  }

  return (
    <Card as="section" aria-labelledby="account-devices-title">
      <h2 id="account-devices-title" className="text-xl">
        Signing out
      </h2>
      <p className="mt-2 text-ink-muted">
        Used a shared or lost phone or computer? Sign out on every device, this one too.
      </p>
      <Button variant="secondary" className="mt-5" onClick={leave} disabled={busy}>
        {busy ? 'Signing out…' : 'Sign out everywhere'}
      </Button>
    </Card>
  )
}

function CloseAccount() {
  const { accountClosed } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const form = useFormProblems({ password: 'close-password' })

  function shut() {
    setOpen(false)
    setPassword('')
    form.reset()
  }

  async function submit(event) {
    event.preventDefault()
    if (!password) return form.show({ password: accounts.fieldMessage('password', 'missing') })
    setBusy(true)
    try {
      await accounts.closeAccount(password)
      accountClosed()
      navigate('/sign-in', { replace: true })
    } catch (error) {
      form.showError(error, accounts.fieldProblems(error, ['password']), 'We couldn’t close it')
      setBusy(false)
    }
  }

  return (
    <Card as="section" aria-labelledby="account-close-title" className="border-danger">
      <h2 id="account-close-title" className="text-xl text-danger">
        Close your account
      </h2>
      <p className="mt-2 text-ink-muted">
        We delete your name, email address and password. You can’t undo this.
      </p>
      <Button variant="secondary" className="mt-5" onClick={() => setOpen(true)}>
        Close my account
      </Button>
      <Dialog open={open} onClose={shut} title="Close your account?" descriptionId="close-copy">
        <form onSubmit={submit} noValidate className="p-5 sm:p-6">
          {form.summary}
          <p id="close-copy" className="mb-6">
            Type your password to show it’s you. We’ll delete your details and sign you out
            everywhere.
          </p>
          <PasswordField
            id="close-password"
            label="Password"
            autoComplete="current-password"
            value={password}
            error={form.errors.password}
            onChange={event => {
              setPassword(event.target.value)
              form.clear('password')
            }}
          />
          <div className="mt-7 flex flex-wrap gap-3">
            <Button type="submit" disabled={busy}>
              {busy ? 'Closing…' : 'Close my account'}
            </Button>
            <Button variant="secondary" onClick={shut}>
              Keep my account
            </Button>
          </div>
        </form>
      </Dialog>
    </Card>
  )
}
