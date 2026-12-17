import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AccountPage, PasswordField, TextField, useFormProblems } from '../components/AccountParts'
import AuthShell from '../components/AuthShell'
import { Button, ButtonLink, Checkbox, EmailSentIcon, Icon, InlineError } from '../components/ui'
import { useAuth } from '../context/Auth'
import {
  checkEmail,
  checkName,
  checkNewPassword,
  NAME_MAX,
  PASSWORD_MIN,
} from '@shared/accountRules.js'
import * as accounts from '../lib/accounts'

export default function SignUp() {
  const { accountsOpen } = useAuth()
  return accountsOpen ? <Join /> : <GuestSignUp />
}

/* Accounts closed: the same guest visit as the sign-in page. */
function GuestSignUp() {
  const navigate = useNavigate()
  const { user, startGuestVisit, signOut, storageMessage } = useAuth()
  return (
    <AuthShell
      title="Join us"
      user={user}
      onEnter={() => {
        startGuestVisit()
        navigate('/account', { replace: true })
      }}
      onSignOut={signOut}
      storageMessage={storageMessage}
      otherPage={{ question: 'Been here before?', to: '/sign-in', label: 'Sign in' }}
    />
  )
}

const ids = {
  name: 'join-name',
  email: 'join-email',
  password: 'join-password',
  acceptPrivacyNotice: 'join-privacy',
}
const fields = Object.keys(ids)
const empty = { name: '', email: '', password: '', acceptPrivacyNotice: false }

function findProblems(values) {
  return {
    name: accounts.fieldMessage('name', checkName(values.name)),
    email: accounts.fieldMessage('email', checkEmail(values.email)),
    password: accounts.fieldMessage('password', checkNewPassword(values.password)),
    acceptPrivacyNotice: values.acceptPrivacyNotice
      ? ''
      : accounts.fieldMessage('acceptPrivacyNotice', 'missing'),
  }
}

/* Accounts open: a member account. Staff accounts are made by an administrator, never here. */
function Join() {
  const { user } = useAuth()
  const [values, setValues] = useState(empty)
  const [sentTo, setSentTo] = useState('')
  const [resent, setResent] = useState(false)
  const [busy, setBusy] = useState(false)
  const headingRef = useRef(null)
  const form = useFormProblems(ids)

  function update(name, value) {
    setValues(current => ({ ...current, [name]: value }))
    form.clear(name)
  }

  async function submit(event) {
    event.preventDefault()
    const found = findProblems(values)
    if (Object.values(found).some(Boolean)) return form.show(found)
    setBusy(true)
    try {
      await accounts.signUp({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      })
      setSentTo(values.email.trim())
      setValues(empty)
      form.reset()
      requestAnimationFrame(() => headingRef.current?.focus())
    } catch (error) {
      form.showError(error, accounts.fieldProblems(error, fields), 'We couldn’t make your account')
    } finally {
      setBusy(false)
    }
  }

  async function resend() {
    try {
      await accounts.resendConfirmation(sentTo)
    } catch {
      // Same answer either way.
    }
    setResent(true)
  }

  if (user) {
    return (
      <AccountPage title="Join us">
        <h2 className="section-title">You already have an account</h2>
        <p className="section-copy">You’re signed in as {user.name}.</p>
        <ButtonLink to="/account" className="mt-6">
          Go to your account
        </ButtonLink>
      </AccountPage>
    )
  }

  if (sentTo) {
    return (
      <AccountPage title="Join us">
        <div className="rise-in">
          <Icon icon={EmailSentIcon} size="lg" className="text-primary-700" />
          <h2 ref={headingRef} tabIndex={-1} className="section-title mt-3">
            Check your email
          </h2>
          <p className="section-copy">
            We’ve sent a link to <strong className="break-all text-ink">{sentTo}</strong>. Open it
            within 24 hours to confirm your address, then sign in.
          </p>
          <p className="mt-4 text-ink-muted">
            Nothing there? Check your spam or junk folder. If it still hasn’t come after a few
            minutes, we can send it again.
          </p>
          <div className="mt-7" role="status">
            {resent ? (
              <p className="font-bold">We’ve sent it again.</p>
            ) : (
              <Button variant="secondary" onClick={resend}>
                Send the link again
              </Button>
            )}
          </div>
          <p className="mt-10 border-t border-border pt-5 text-ink-muted">
            Typed the wrong address?{' '}
            <button
              type="button"
              className="inline-link min-h-11"
              onClick={() => {
                setSentTo('')
                setResent(false)
              }}
            >
              Start again
            </button>
          </p>
        </div>
      </AccountPage>
    )
  }

  const privacy = ids.acceptPrivacyNotice
  return (
    <AccountPage
      title="Join us"
      intro="Make an account to nominate someone for the awards. It’s free and takes a minute."
    >
      <form onSubmit={submit} noValidate>
        {form.summary}
        <div className="grid gap-6">
          <TextField
            id={ids.name}
            label="Your name"
            hint="What we should call you when we write to you."
            autoComplete="name"
            maxLength={NAME_MAX + 20}
            value={values.name}
            error={form.errors.name}
            onChange={event => update('name', event.target.value)}
          />
          <TextField
            id={ids.email}
            label="Email address"
            hint="We’ll send a link to check it’s yours."
            type="email"
            autoComplete="email"
            inputMode="email"
            spellCheck={false}
            value={values.email}
            error={form.errors.email}
            onChange={event => update('email', event.target.value)}
          />
          <PasswordField
            id={ids.password}
            label="Choose a password"
            hint={`At least ${PASSWORD_MIN} characters. Three or four random words are easy to remember and hard to guess.`}
            autoComplete="new-password"
            value={values.password}
            error={form.errors.password}
            onChange={event => update('password', event.target.value)}
          />
          <div className="grid gap-2">
            <p id={`${privacy}-hint`} className="text-ink-muted">
              We keep your name and email address to run your account and to write to you about what
              you send us. Read{' '}
              <Link to="/privacy" className="inline-link">
                how we look after your details
              </Link>
              .
            </p>
            <Checkbox
              id={privacy}
              label="I’ve read how you look after my details"
              checked={values.acceptPrivacyNotice}
              aria-invalid={Boolean(form.errors.acceptPrivacyNotice) || undefined}
              aria-describedby={[
                `${privacy}-hint`,
                form.errors.acceptPrivacyNotice && `${privacy}-error`,
              ]
                .filter(Boolean)
                .join(' ')}
              onChange={event => update('acceptPrivacyNotice', event.target.checked)}
            />
            <InlineError id={`${privacy}-error`} announce={false}>
              {form.errors.acceptPrivacyNotice}
            </InlineError>
          </div>
        </div>
        <Button type="submit" className="mt-8" disabled={busy}>
          {busy ? 'Making your account…' : 'Make my account'}
        </Button>
      </form>
      <p className="mt-10 border-t border-border pt-5 text-ink-muted">
        Been here before?{' '}
        <Link to="/sign-in" className="inline-link">
          Sign in
        </Link>
      </p>
      <p className="mt-3 text-ink-muted">
        Looking after the website for us? Staff accounts are set up by our administrator, not here.
      </p>
    </AccountPage>
  )
}
