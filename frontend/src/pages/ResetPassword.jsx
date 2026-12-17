import { useRef, useState } from 'react'
import {
  AccountPage,
  PasswordField,
  useFormProblems,
  useTokenFromLink,
} from '../components/AccountParts'
import { Button, ButtonLink } from '../components/ui'
import { checkNewPassword, PASSWORD_MIN } from '@shared/accountRules.js'
import { chooseNewPassword, fieldMessage, fieldProblems } from '../lib/accounts'

const ids = { password: 'reset-password' }

/** Where the link in the "Choose a new password" email leads. */
export default function ResetPassword() {
  const token = useTokenFromLink()
  const [password, setPassword] = useState('')
  const [result, setResult] = useState(token ? 'form' : 'expired')
  const [busy, setBusy] = useState(false)
  const headingRef = useRef(null)
  const form = useFormProblems(ids)

  const show = next => {
    setResult(next)
    requestAnimationFrame(() => headingRef.current?.focus())
  }

  async function submit(event) {
    event.preventDefault()
    const problem = fieldMessage('password', checkNewPassword(password))
    if (problem) return form.show({ password: problem })
    setBusy(true)
    try {
      await chooseNewPassword(token, password)
      setPassword('')
      show('changed')
    } catch (error) {
      if (error.code === 'link_expired') return show('expired')
      form.showError(error, fieldProblems(error, ['password']), 'We couldn’t change your password')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AccountPage title="Choose a new password" crumb="New password">
      {result === 'form' && (
        <form onSubmit={submit} noValidate>
          {form.summary}
          <PasswordField
            id={ids.password}
            label="New password"
            hint={`At least ${PASSWORD_MIN} characters. Three or four random words are easy to remember and hard to guess.`}
            autoComplete="new-password"
            value={password}
            error={form.errors.password}
            onChange={event => {
              setPassword(event.target.value)
              form.clear('password')
            }}
          />
          <Button type="submit" className="mt-7" disabled={busy}>
            {busy ? 'Saving…' : 'Save my new password'}
          </Button>
        </form>
      )}
      {result === 'changed' && (
        <div className="rise-in" role="status">
          <h2 ref={headingRef} tabIndex={-1} className="section-title">
            Your password has changed
          </h2>
          <p className="section-copy">
            For your safety we’ve signed you out everywhere. Sign in again with your new password.
          </p>
          <ButtonLink to="/sign-in" className="mt-6">
            Sign in
          </ButtonLink>
        </div>
      )}
      {result === 'expired' && (
        <div className="rise-in" role="status">
          <h2 ref={headingRef} tabIndex={-1} className="section-title">
            This link doesn’t work any more
          </h2>
          <p className="section-copy">
            Links to choose a new password work for an hour, and only once. Ask for a new one.
          </p>
          <ButtonLink to="/forgot-password" className="mt-6">
            Send me a new link
          </ButtonLink>
        </div>
      )}
    </AccountPage>
  )
}
