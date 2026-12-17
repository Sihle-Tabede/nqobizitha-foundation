import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AccountPage, TextField, useFormProblems } from '../components/AccountParts'
import { Button, EmailSentIcon, Icon } from '../components/ui'
import { checkEmail } from '@shared/accountRules.js'
import { askForPasswordLink, fieldMessage, fieldProblems } from '../lib/accounts'

const ids = { email: 'forgot-email' }

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [busy, setBusy] = useState(false)
  const headingRef = useRef(null)
  const form = useFormProblems(ids)

  async function submit(event) {
    event.preventDefault()
    const problem = fieldMessage('email', checkEmail(email))
    if (problem) return form.show({ email: problem })
    setBusy(true)
    try {
      await askForPasswordLink(email.trim())
      setSentTo(email.trim())
      requestAnimationFrame(() => headingRef.current?.focus())
    } catch (error) {
      form.showError(error, fieldProblems(error, ['email']), 'We couldn’t send the link')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AccountPage
      title="Forgotten your password?"
      crumb="Forgotten password"
      intro="It happens. We’ll email you a link to choose a new one."
    >
      {sentTo ? (
        <div className="rise-in" role="status">
          <Icon icon={EmailSentIcon} size="lg" className="text-primary-700" />
          <h2 ref={headingRef} tabIndex={-1} className="section-title mt-3">
            Check your email
          </h2>
          {/* The same words whether or not there's an account, so nobody can find out. */}
          <p className="section-copy">
            If there’s an account for <strong className="break-all text-ink">{sentTo}</strong>,
            we’ve sent it a link. Open it within an hour to choose a new password.
          </p>
          <p className="mt-4 text-ink-muted">
            Nothing there? Check your spam or junk folder, or make sure you typed the address you
            joined with.{' '}
            <button type="button" className="inline-link min-h-11" onClick={() => setSentTo('')}>
              Try another address
            </button>
          </p>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          {form.summary}
          <TextField
            id={ids.email}
            label="Email address"
            hint="The one you joined with."
            type="email"
            autoComplete="email"
            inputMode="email"
            spellCheck={false}
            value={email}
            error={form.errors.email}
            onChange={event => {
              setEmail(event.target.value)
              form.clear('email')
            }}
          />
          <Button type="submit" className="mt-7" disabled={busy}>
            {busy ? 'Sending…' : 'Send me a link'}
          </Button>
        </form>
      )}
      <p className="mt-10 border-t border-border pt-5 text-ink-muted">
        Remembered it?{' '}
        <Link to="/sign-in" className="inline-link">
          Sign in
        </Link>
      </p>
    </AccountPage>
  )
}
