import { useCallback, useEffect, useRef, useState } from 'react'
import { AccountPage, useTokenFromLink } from '../components/AccountParts'
import { Button, ButtonLink, StatusBanner } from '../components/ui'
import { confirmEmail, problemMessage } from '../lib/accounts'

/** Where the link in the "Confirm your email address" email leads. */
export default function VerifyEmail() {
  const token = useTokenFromLink()
  const [result, setResult] = useState(token ? 'checking' : 'expired')
  const [problem, setProblem] = useState('')
  const started = useRef(false)
  const headingRef = useRef(null)

  const check = useCallback(() => {
    setResult('checking')
    confirmEmail(token)
      .then(() => setResult('confirmed'))
      .catch(error => {
        setProblem(problemMessage(error))
        setResult(error.code === 'link_expired' ? 'expired' : 'failed')
      })
      .finally(() => requestAnimationFrame(() => headingRef.current?.focus()))
  }, [token])

  // Once only: a link works once, so checking it twice would say it had run out.
  useEffect(() => {
    if (!token || started.current) return
    started.current = true
    check()
  }, [token, check])

  return (
    <AccountPage title="Confirm your email address" crumb="Confirm your email">
      <div role="status">
        {result === 'checking' && <p>Checking your link…</p>}
        {result === 'confirmed' && (
          <div className="rise-in">
            <h2 ref={headingRef} tabIndex={-1} className="section-title">
              Your email address is confirmed
            </h2>
            <p className="section-copy">Thank you. You can sign in now.</p>
            <ButtonLink to="/sign-in" className="mt-6">
              Sign in
            </ButtonLink>
          </div>
        )}
        {result === 'expired' && (
          <div className="rise-in">
            <h2 ref={headingRef} tabIndex={-1} className="section-title">
              This link doesn’t work any more
            </h2>
            <p className="section-copy">
              Links work for 24 hours, and only once. If you’ve used it already, just sign in. If
              not, sign in anyway and we’ll offer to send you a new one.
            </p>
            <ButtonLink to="/sign-in" className="mt-6">
              Sign in
            </ButtonLink>
          </div>
        )}
        {result === 'failed' && (
          <div className="rise-in">
            <h2 ref={headingRef} tabIndex={-1} className="section-title">
              We couldn’t confirm your email address
            </h2>
            <StatusBanner tone="warning" className="mt-6">
              {problem}
            </StatusBanner>
            <Button className="mt-6" onClick={check}>
              Try again
            </Button>
          </div>
        )}
      </div>
    </AccountPage>
  )
}
