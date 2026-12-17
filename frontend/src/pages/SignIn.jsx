import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  AccountPage,
  PasswordField,
  safeReturn,
  TextField,
  useFormProblems,
} from '../components/AccountParts'
import AuthShell from '../components/AuthShell'
import { Button, ButtonLink, CopyIcon, Icon, StatusBanner } from '../components/ui'
import { useAuth } from '../context/Auth'
import { checkEmail, CODE_LENGTH, cleanCode, looksLikeCode } from '@shared/accountRules.js'
import * as accounts from '../lib/accounts'
import { ADMIN_PREVIEW_ENABLED } from '../lib/adminPreview'
import { isStaff } from '../lib/roles'

export default function SignIn() {
  const { accountsOpen } = useAuth()
  return accountsOpen ? <AccountSignIn /> : <GuestSignIn />
}

/* Accounts closed: look around as a guest, or open the admin preview. */
function GuestSignIn() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, startGuestVisit, startAdminPreview, signOut, storageMessage } = useAuth()

  function go(visitor, fallback) {
    const to = safeReturn(location.state?.from, { staff: isStaff(visitor) })
    navigate(to || fallback, { replace: true, state: null })
  }

  return (
    <AuthShell
      title="Sign in"
      user={user}
      onEnter={() => go(startGuestVisit().user, '/account')}
      onOpenAdmin={() => {
        const result = startAdminPreview()
        if (result.ok) go(result.user, '/admin')
      }}
      onSignOut={signOut}
      storageMessage={storageMessage}
      otherPage={{ question: 'Don’t have an account?', to: '/sign-up', label: 'Join us' }}
    />
  )
}

const ids = { email: 'sign-in-email', password: 'sign-in-password' }
const codeIds = { code: 'sign-in-code', recoveryCode: 'sign-in-recovery-code' }

const endedMessages = {
  expired: 'You’ve been signed out because your session ended. Please sign in again.',
  idle: 'We signed you out after 30 minutes without any activity, to keep the website safe.',
  closed: 'Your account is closed, and we’ve deleted your name, email address and password.',
}

/** Where to go once signed in. */
function destination(from, user) {
  const staff = isStaff(user)
  return safeReturn(from, { staff }) || (staff && ADMIN_PREVIEW_ENABLED ? '/admin' : '/account')
}

/* Accounts open: email and password, then a code for staff. */
function AccountSignIn() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from
  const { status, user, endedBecause, unreachable, signedIn, signOut } = useAuth()
  // 'password', then 'code' (or 'setup' the first time) for staff, then 'saved' after setup.
  const [step, setStep] = useState('password')
  const [setup, setSetup] = useState(null)
  const [recoveryCodes, setRecoveryCodes] = useState([])
  const [pendingUser, setPendingUser] = useState(null)
  const [busy, setBusy] = useState(false)
  const [notVerified, setNotVerified] = useState(false)
  const [resent, setResent] = useState(false)
  const headingRef = useRef(null)
  const [values, setValues] = useState({ email: '', password: '' })
  const form = useFormProblems(ids)

  const moveTo = next => {
    setStep(next)
    requestAnimationFrame(() => headingRef.current?.focus())
  }

  function update(name, value) {
    setValues(current => ({ ...current, [name]: value }))
    form.clear(name)
  }

  function finish(account) {
    signedIn(account)
    navigate(destination(from, account), { replace: true, state: null })
  }

  async function submitPassword(event) {
    event.preventDefault()
    const found = {
      email: accounts.fieldMessage('email', checkEmail(values.email)),
      password: values.password ? '' : accounts.fieldMessage('password', 'missing'),
    }
    setNotVerified(false)
    setResent(false)
    if (found.email || found.password) return form.show(found)
    setBusy(true)
    try {
      const answer = await accounts.signIn(values.email.trim(), values.password)
      form.reset()
      setValues(current => ({ ...current, password: '' }))
      if (answer.status === 'mfa_required') moveTo('code')
      else if (answer.status === 'mfa_setup_required') {
        setSetup(answer.setup)
        moveTo('setup')
      } else finish(answer.user)
    } catch (error) {
      setNotVerified(error.code === 'email_not_verified')
      form.showError(
        error,
        accounts.fieldProblems(error, ['email', 'password']),
        'We couldn’t sign you in',
      )
    } finally {
      setBusy(false)
    }
  }

  async function resend() {
    try {
      await accounts.resendConfirmation(values.email.trim())
    } catch {
      // The answer is the same either way, so nobody can learn who has an account.
    }
    setResent(true)
  }

  function startAgain(error) {
    setSetup(null)
    moveTo('password')
    if (error) form.showError(error, {}, 'We couldn’t sign you in')
  }

  if (step === 'saved') {
    return (
      <AccountPage title="Sign in" intro="One last thing before you carry on.">
        <SavedCodes
          headingRef={headingRef}
          codes={recoveryCodes}
          onDone={() => finish(pendingUser)}
        />
      </AccountPage>
    )
  }

  if (status === 'loading') {
    return (
      <AccountPage title="Sign in">
        <p role="status" className="appear-after-pause">
          Checking whether you’re signed in…
        </p>
      </AccountPage>
    )
  }

  if (user) {
    const toAdmin = isStaff(user) && ADMIN_PREVIEW_ENABLED
    return (
      <AccountPage title="Sign in">
        <div role="status">
          <h2 className="section-title">You’re signed in</h2>
          <p className="section-copy">
            You’re signed in as {user.name} ({user.email}).
          </p>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {toAdmin && <ButtonLink to="/admin">Go to the admin</ButtonLink>}
          <ButtonLink to="/account" variant={toAdmin ? 'secondary' : undefined}>
            Go to your account
          </ButtonLink>
          <Button variant="secondary" onClick={signOut}>
            Sign out
          </Button>
        </div>
      </AccountPage>
    )
  }

  return (
    <AccountPage title="Sign in" intro="Welcome back. Sign in to nominate someone for the awards.">
      {step === 'code' && (
        <CodeStep headingRef={headingRef} onSignedIn={finish} onStartAgain={startAgain} />
      )}
      {step === 'setup' && setup && (
        <SetupStep
          headingRef={headingRef}
          setup={setup}
          onDone={answer => {
            setRecoveryCodes(answer.recoveryCodes ?? [])
            setPendingUser(answer.user)
            moveTo('saved')
          }}
          onStartAgain={startAgain}
        />
      )}
      {step === 'password' && (
        <>
          {endedMessages[endedBecause] && (
            <StatusBanner tone="info" title="Signed out" className="mb-8">
              {endedMessages[endedBecause]}
            </StatusBanner>
          )}
          {unreachable && (
            <StatusBanner
              tone="warning"
              title="We can’t reach our accounts service"
              className="mb-8"
            >
              Signing in may not work right now. Please try again in a few minutes.
            </StatusBanner>
          )}
          {from?.startsWith('/awards/nominate') && (
            <StatusBanner tone="info" title="Sign in to nominate someone" className="mb-8">
              Nominations need an account, so we can reach you about the person you put forward.
            </StatusBanner>
          )}
          <form onSubmit={submitPassword} noValidate>
            {form.summary}
            <h2 ref={headingRef} tabIndex={-1} className="sr-only">
              Your email address and password
            </h2>
            <div className="grid gap-6">
              <TextField
                id={ids.email}
                label="Email address"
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
                label="Password"
                autoComplete="current-password"
                value={values.password}
                error={form.errors.password}
                onChange={event => update('password', event.target.value)}
              />
            </div>
            <p className="mt-3">
              <Link to="/forgot-password" className="inline-link inline-flex min-h-11 items-center">
                Forgotten your password?
              </Link>
            </p>
            <Button type="submit" className="mt-6" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
          {notVerified && (
            <div className="mt-8" role="status">
              {resent ? (
                <p className="font-bold">
                  If that address has an account waiting to be confirmed, we’ve sent a new link. It
                  works for 24 hours.
                </p>
              ) : (
                <Button variant="secondary" onClick={resend}>
                  Send the confirmation link again
                </Button>
              )}
            </div>
          )}
          <p className="mt-10 border-t border-border pt-5 text-ink-muted">
            New here?{' '}
            <Link to="/sign-up" className="inline-link">
              Join us
            </Link>
          </p>
        </>
      )}
    </AccountPage>
  )
}

/* Staff: the 6-digit code from their authenticator app, or a recovery code. */
function CodeStep({ headingRef, onSignedIn, onStartAgain }) {
  const [useRecovery, setUseRecovery] = useState(false)
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const form = useFormProblems(codeIds)
  const field = useRecovery ? 'recoveryCode' : 'code'

  useEffect(() => {
    headingRef.current?.focus()
  }, [headingRef])

  async function submit(event) {
    event.preventDefault()
    if (!value.trim()) return form.show({ [field]: accounts.fieldMessage(field, 'missing') })
    if (!useRecovery && !looksLikeCode(value)) {
      return form.show({ code: accounts.fieldMessage('code', 'invalid') })
    }
    setBusy(true)
    try {
      const answer = useRecovery
        ? await accounts.verifyRecoveryCode(value.trim())
        : await accounts.verifyCode(cleanCode(value))
      onSignedIn(answer.user)
    } catch (error) {
      if (error.code === 'mfa_expired') return onStartAgain(error)
      setValue('')
      form.showError(error, accounts.fieldProblems(error, [field]), 'That didn’t work')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      {form.summary}
      <h2 ref={headingRef} tabIndex={-1} className="section-title">
        {useRecovery ? 'Use a recovery code' : 'Enter the code from your app'}
      </h2>
      <p className="section-copy">
        {useRecovery
          ? 'Type one of the recovery codes you saved when you set up two-step sign-in. Each one works once.'
          : 'Staff accounts need a second check. Open the authenticator app on your phone and type the code it shows for Nqobizitha Foundation.'}
      </p>
      <div className="mt-6 max-w-xs">
        {useRecovery ? (
          <TextField
            key="recovery"
            id={codeIds.recoveryCode}
            label="Recovery code"
            autoComplete="off"
            spellCheck={false}
            value={value}
            error={form.errors.recoveryCode}
            onChange={event => {
              setValue(event.target.value)
              form.clear('recoveryCode')
            }}
          />
        ) : (
          <TextField
            key="code"
            id={codeIds.code}
            label={`${CODE_LENGTH}-digit code`}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={CODE_LENGTH + 2}
            value={value}
            error={form.errors.code}
            onChange={event => {
              setValue(event.target.value)
              form.clear('code')
            }}
          />
        )}
      </div>
      <div className="mt-7 flex flex-wrap gap-3">
        <Button type="submit" disabled={busy}>
          {busy ? 'Checking…' : 'Carry on'}
        </Button>
        <Button variant="secondary" onClick={() => onStartAgain()}>
          Start again
        </Button>
      </div>
      <p className="mt-6">
        <button
          type="button"
          className="inline-link min-h-11 text-left"
          onClick={() => {
            setUseRecovery(current => !current)
            setValue('')
            form.reset()
          }}
        >
          {useRecovery
            ? 'Use the code from my app instead'
            : 'Can’t use your app? Use a recovery code'}
        </button>
      </p>
    </form>
  )
}

const inGroups = text => text.match(/.{1,4}/g)?.join(' ') ?? text

/* Staff, the first time: add the account to an authenticator app. */
function SetupStep({ headingRef, setup, onDone, onStartAgain }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const form = useFormProblems({ code: 'setup-code' })

  useEffect(() => {
    headingRef.current?.focus()
  }, [headingRef])

  async function copyKey() {
    try {
      await navigator.clipboard.writeText(setup.secret)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (!looksLikeCode(code)) {
      return form.show({ code: accounts.fieldMessage('code', code.trim() ? 'invalid' : 'missing') })
    }
    setBusy(true)
    try {
      onDone(await accounts.confirmAppSetup(cleanCode(code)))
    } catch (error) {
      if (error.code === 'mfa_expired') return onStartAgain(error)
      setCode('')
      form.showError(error, accounts.fieldProblems(error, ['code']), 'That didn’t work')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      {form.summary}
      <h2 ref={headingRef} tabIndex={-1} className="section-title">
        Set up two-step sign-in
      </h2>
      <p className="section-copy">
        Staff accounts need a second check, so nobody can get in with a password alone. You only do
        this once.
      </p>
      <ol className="mt-8 grid list-decimal gap-6 pl-6">
        <li>
          <p className="font-bold">
            Get an authenticator app on your phone, if you don’t have one.
          </p>
          <p className="mt-1 text-ink-muted">Any app that makes 6-digit sign-in codes will do.</p>
        </li>
        <li>
          {typeof setup.qrSvg === 'string' && setup.qrSvg.startsWith('<svg') && (
            <>
              <p className="font-bold">In the app, add an account and scan this code:</p>
              <img
                src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(setup.qrSvg)}`}
                alt="A QR code holding the key below"
                width="192"
                height="192"
                className="mt-3 rounded-sm border border-border-strong bg-surface p-2"
              />
              <p className="mt-4 text-ink-muted">Can’t scan it? Type in this key instead:</p>
            </>
          )}
          {!(typeof setup.qrSvg === 'string' && setup.qrSvg.startsWith('<svg')) && (
            <p className="font-bold">In the app, add an account and type in this key:</p>
          )}
          <p className="mt-3 break-all rounded-sm border border-border-strong bg-surface-muted p-4 font-mono text-lg tracking-wider">
            {inGroups(setup.secret)}
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button variant="secondary" size="sm" onClick={copyKey}>
              <Icon icon={CopyIcon} />
              {copied ? 'Key copied' : 'Copy the key'}
            </Button>
            {setup.otpauthUri?.startsWith('otpauth://') && (
              <a href={setup.otpauthUri} className="btn btn-sm btn-secondary">
                Open it in my app
              </a>
            )}
          </div>
        </li>
        <li>
          <p className="font-bold">Type the 6-digit code the app now shows.</p>
          <div className="mt-3 max-w-xs">
            <TextField
              id="setup-code"
              label={`${CODE_LENGTH}-digit code`}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={CODE_LENGTH + 2}
              value={code}
              error={form.errors.code}
              onChange={event => {
                setCode(event.target.value)
                form.clear('code')
              }}
            />
          </div>
        </li>
      </ol>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button type="submit" disabled={busy}>
          {busy ? 'Checking…' : 'Finish setting up'}
        </Button>
        <Button variant="secondary" onClick={() => onStartAgain()}>
          Start again
        </Button>
      </div>
    </form>
  )
}

/* After setup: the recovery codes, shown once. */
function SavedCodes({ headingRef, codes, onDone }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    headingRef.current?.focus()
  }, [headingRef])

  async function copy() {
    try {
      await navigator.clipboard.writeText(codes.join('\n'))
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div>
      <h2 ref={headingRef} tabIndex={-1} className="section-title">
        Keep these recovery codes safe
      </h2>
      <p className="section-copy">
        If you lose your phone, each code lets you sign in once. Write them down or save them
        somewhere private. We won’t show them again.
      </p>
      <ul
        aria-label="Recovery codes"
        className="mt-6 grid gap-2 rounded-sm border border-border-strong bg-surface-muted p-5 font-mono text-lg sm:grid-cols-2"
      >
        {codes.map(code => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="mt-7 flex flex-wrap gap-3">
        <Button onClick={onDone}>I’ve saved them, carry on</Button>
        <Button variant="secondary" onClick={copy}>
          <Icon icon={CopyIcon} />
          {copied ? 'Codes copied' : 'Copy the codes'}
        </Button>
      </div>
    </div>
  )
}
