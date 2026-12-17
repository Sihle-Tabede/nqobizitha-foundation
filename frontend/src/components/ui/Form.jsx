import { useState } from 'react'
import Icon from './Icon'
import { HideIcon, ShowIcon } from './icons'

export function Field({ children, className = '' }) {
  return <div className={`grid content-start gap-2 ${className}`}>{children}</div>
}

export function Label({ children, htmlFor, className = '' }) {
  return (
    <label htmlFor={htmlFor} className={`label ${className}`}>
      {children}
    </label>
  )
}

export function HelperText({ id, children }) {
  return (
    <p id={id} className="text-sm text-ink-muted">
      {children}
    </p>
  )
}

/**
 * The message under a field that needs fixing. It fades in and reads itself out as it
 * appears, unless an ErrorSummary already does that for the whole form (`announce={false}`).
 */
export function InlineError({ id, children, announce = true }) {
  if (!children) return null
  return (
    <p
      id={id}
      role={announce ? 'alert' : undefined}
      className="fade-in text-sm font-bold text-danger"
    >
      {children}
    </p>
  )
}

/**
 * The box at the top of a long form after someone presses submit with answers
 * missing: how many things need fixing, each one a link to its question. Move focus
 * here (pass `ref`) so a screen reader reads it all out once. Fixing an answer takes
 * it off the list. A problem without an `id` (we couldn't reach the server, say) is shown
 * as plain words. Pass `title` to say what went wrong in place of the count.
 * @param {{problems: Array<{id?: string, message: string}>, title?: string, ref?: object}} props
 */
export function ErrorSummary({ problems, title, ref }) {
  if (!problems.length) return null
  const goTo = (event, id) => {
    event.preventDefault()
    const field = document.getElementById(id)
    if (!field) return
    // Show the question as well as the box to type in, then put the cursor there.
    const question =
      field.closest('fieldset')?.querySelector('legend') ?? field.labels?.[0] ?? field
    question.scrollIntoView?.({ block: 'start' })
    field.focus({ preventScroll: true })
  }
  // Focus lands on the box itself, so a screen reader reads out the heading and the list. A plain
  // box can't take a name of its own (aria-labelledby), so it has none.
  return (
    <div
      ref={ref}
      tabIndex={-1}
      className="rise-in mb-8 rounded-card border-2 border-danger bg-danger-50 p-5 sm:p-6"
    >
      <h2 className="text-xl">
        {title ??
          (problems.length === 1
            ? 'There is 1 thing to fix'
            : `There are ${problems.length} things to fix`)}
      </h2>
      <ul className="mt-3 grid gap-1">
        {problems.map(({ id, message }) => (
          <li key={id ?? message}>
            {!id ? (
              <p className="py-2 font-bold text-danger">{message}</p>
            ) : (
              <a
                href={`#${id}`}
                onClick={event => goTo(event, id)}
                className="inline-flex min-h-11 items-center font-bold text-danger underline underline-offset-4"
              >
                {message}
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Input({ className = '', invalid = false, ...props }) {
  return <input className={`field ${className}`} aria-invalid={invalid || undefined} {...props} />
}

/**
 * A password box with a Show button, so people can check what they typed. Pass the same
 * props as Input, including `id`, `autoComplete` ('current-password' or 'new-password')
 * and `aria-describedby`.
 */
export function PasswordInput({ className = '', invalid = false, ...props }) {
  const [shown, setShown] = useState(false)
  return (
    <div className="flex gap-2">
      <input
        {...props}
        type={shown ? 'text' : 'password'}
        className={`field min-w-0 flex-1 ${className}`}
        aria-invalid={invalid || undefined}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
      />
      <button
        type="button"
        aria-label="Show password"
        aria-pressed={shown}
        aria-controls={props.id}
        onClick={() => setShown(value => !value)}
        className="btn btn-secondary min-w-[5.5rem] shrink-0 px-3"
      >
        <Icon icon={shown ? HideIcon : ShowIcon} />
        Show
      </button>
    </div>
  )
}

export function Textarea({ className = '', invalid = false, ...props }) {
  return (
    <textarea
      className={`field min-h-32 resize-y ${className}`}
      aria-invalid={invalid || undefined}
      {...props}
    />
  )
}

export function Select({ className = '', invalid = false, children, ...props }) {
  return (
    <select className={`field ${className}`} aria-invalid={invalid || undefined} {...props}>
      {children}
    </select>
  )
}

function Choice({ type, id, label, description, className = '', ...props }) {
  return (
    <label htmlFor={id} className={`choice ${className}`}>
      <input id={id} type={type} {...props} />
      <span>
        <span className={description ? 'font-bold' : ''}>{label}</span>
        {description && <span className="mt-0.5 block text-sm text-ink-muted">{description}</span>}
      </span>
    </label>
  )
}

export function Checkbox(props) {
  return <Choice type="checkbox" {...props} />
}

export function Radio(props) {
  return <Choice type="radio" {...props} />
}
