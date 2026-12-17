import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { problemMessage } from '../lib/accounts'
import {
  ErrorSummary,
  Field,
  HelperText,
  InlineError,
  Input,
  Label,
  PageHeader,
  PasswordInput,
  Section,
} from './ui'

/** The frame every account page shares: the green header, then a narrow column. */
export function AccountPage({ title, intro, crumb = title, children }) {
  return (
    <>
      <PageHeader title={title} intro={intro} breadcrumbs={[{ label: crumb }]} />
      <Section>
        <div className="max-w-xl">{children}</div>
      </Section>
    </>
  )
}

/**
 * What a form needs to show its problems: a message for each field and, for a failure that
 * isn't about one field, a problem for the whole form. `show` puts the box at the top of
 * the form and moves focus to it, so a screen reader reads it out.
 * @param {Record<string, string>} ids The id of each field's input, by field name, in page order.
 */
export function useFormProblems(ids) {
  const [errors, setErrors] = useState({})
  const [problem, setProblem] = useState(null)
  const summaryRef = useRef(null)

  const show = useCallback((found, formProblem = null) => {
    setErrors(found)
    setProblem(formProblem)
    if (Object.values(found).some(Boolean) || formProblem) {
      requestAnimationFrame(() => summaryRef.current?.focus())
    }
  }, [])

  /** Shows an ApiError: its field problems if it has any, otherwise what went wrong. */
  const showError = useCallback(
    (error, fieldMessages, title) => {
      if (Object.values(fieldMessages).some(Boolean)) show(fieldMessages)
      else show({}, { title, message: problemMessage(error) })
    },
    [show],
  )

  const clear = useCallback(name => {
    setErrors(current => (current[name] ? { ...current, [name]: '' } : current))
  }, [])

  const summary = (
    <ErrorSummary
      ref={summaryRef}
      title={problem?.title}
      problems={
        problem
          ? [{ message: problem.message }]
          : Object.keys(ids)
              .filter(name => errors[name])
              .map(name => ({ id: ids[name], message: errors[name] }))
      }
    />
  )

  return { errors, show, showError, clear, summary, reset: () => show({}) }
}

// Ties the box to its hint and error, so screen readers read them with the label.
function described(id, hint, error) {
  return [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
}

/** A labelled text box with an optional hint and its error underneath. */
export function TextField({ id, label, hint, error, ...props }) {
  return (
    <Field>
      <Label htmlFor={id}>{label}</Label>
      {hint && <HelperText id={`${id}-hint`}>{hint}</HelperText>}
      <Input
        id={id}
        invalid={Boolean(error)}
        aria-describedby={described(id, hint, error)}
        {...props}
      />
      <InlineError id={`${id}-error`} announce={false}>
        {error}
      </InlineError>
    </Field>
  )
}

/** A labelled password box with a Show button. */
export function PasswordField({ id, label, hint, error, ...props }) {
  return (
    <Field>
      <Label htmlFor={id}>{label}</Label>
      {hint && <HelperText id={`${id}-hint`}>{hint}</HelperText>}
      <PasswordInput
        id={id}
        invalid={Boolean(error)}
        aria-describedby={described(id, hint, error)}
        {...props}
      />
      <InlineError id={`${id}-error`} announce={false}>
        {error}
      </InlineError>
    </Field>
  )
}

/** The address a sign-in may go back to: only our own pages, and the admin only for staff. */
export function safeReturn(from, { staff = false } = {}) {
  if (
    typeof from !== 'string' ||
    !from.startsWith('/') ||
    from.startsWith('//') ||
    from.includes('\\')
  )
    return null
  if (from === '/admin' || from.startsWith('/admin/')) return staff ? from : null
  if (from.startsWith('/awards/nominate') || from === '/account') return from
  return null
}

/**
 * The token from an emailed link (?token=…). It is read once, then taken out of the address
 * bar, so it doesn't stay in the browser's history or get shared with the page's address.
 */
export function useTokenFromLink() {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const [token] = useState(() => new URLSearchParams(search).get('token') ?? '')
  useEffect(() => {
    if (new URLSearchParams(search).has('token')) navigate(pathname, { replace: true })
  }, [navigate, pathname, search])
  return token
}
