import { useRef, useState } from 'react'
import { STAFF_ROLES } from '@shared/roles.js'
import { checkEmail, checkName } from '@shared/accountRules.js'
import {
  AddIcon,
  Badge,
  Button,
  Checkbox,
  Dialog,
  Field,
  HelperText,
  Icon,
  InlineError,
  Input,
  Label,
} from '../../components/ui'
import { fieldMessage } from '../../lib/accounts'
import { roleLabels } from '../../lib/roles'
import { addStaff, changeRoles, getStaff, moveStaff, whatWentWrong } from './adminApi'
import { useLoaded } from './useLoaded'
import Waiting from './Waiting'

// What each role may do, for whoever hands them out.
const roleCopy = {
  content_editor: 'Writes drafts for the website.',
  awards_officer: 'Looks after past winners, and decides on nominations.',
  independent_reviewer: 'Will check the voting. Sees the voting section for now.',
  results_officer: 'Will prepare the results. Sees the voting section for now.',
  approver: 'Checks and publishes drafts, decides on nominations, and reads the activity log.',
  administrator: 'Looks after staff accounts and writes drafts. Add Approver to publish too.',
  auditor: 'Reads the activity log, and changes nothing.',
}

function StaffForm({ person, onClose, onSaved }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [roles, setRoles] = useState(person?.roles ?? [])
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const found = {
      name: person ? '' : fieldMessage('name', checkName(name)),
      email: person ? '' : fieldMessage('email', checkEmail(email)),
      roles: roles.length ? '' : 'Choose at least one role.',
    }
    setErrors(found)
    const first = ['name', 'email', 'roles'].find(key => found[key])
    if (first) {
      document
        .getElementById(first === 'roles' ? `role-${STAFF_ROLES[0]}` : `staff-${first}`)
        ?.focus()
      return
    }
    setBusy(true)
    try {
      if (person) {
        const { staff } = await changeRoles(person.id, roles)
        onSaved(staff, `${staff.name}’s roles are changed. They need to sign in again.`)
      } else {
        const { staff, isNew } = await addStaff({ name, email, roles })
        onSaved(
          staff,
          isNew
            ? `${staff.name} is added. We’ve emailed a link to choose a password, which works for 24 hours.`
            : `${staff.name} already had an account, and now has these roles too.`,
        )
      }
    } catch (error) {
      setErrors({ form: whatWentWrong(error) })
      setBusy(false)
    }
  }

  return (
    <Dialog open onClose={onClose} title={person ? `Roles for ${person.name}` : 'Add someone'}>
      <form onSubmit={submit} noValidate className="grid gap-6 px-5 py-6 sm:px-6">
        {!person && (
          <>
            <Field>
              <Label htmlFor="staff-name">Their full name</Label>
              <Input
                id="staff-name"
                value={name}
                maxLength={80}
                autoComplete="off"
                invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'staff-name-error' : undefined}
                onChange={event => setName(event.target.value)}
              />
              <InlineError id="staff-name-error">{errors.name}</InlineError>
            </Field>
            <Field>
              <Label htmlFor="staff-email">Their own email address</Label>
              <HelperText id="staff-email-hint">
                Never one that several people share, so the activity log can say who did what.
              </HelperText>
              <Input
                id="staff-email"
                type="email"
                value={email}
                autoComplete="off"
                invalid={Boolean(errors.email)}
                aria-describedby={`staff-email-hint${errors.email ? ' staff-email-error' : ''}`}
                onChange={event => setEmail(event.target.value)}
              />
              <InlineError id="staff-email-error">{errors.email}</InlineError>
            </Field>
          </>
        )}
        <fieldset>
          <legend className="label">What may they do?</legend>
          <div className="mt-3 grid gap-2">
            {STAFF_ROLES.map(role => (
              <Checkbox
                key={role}
                id={`role-${role}`}
                label={roleLabels[role]}
                description={roleCopy[role]}
                checked={roles.includes(role)}
                onChange={event =>
                  setRoles(current =>
                    event.target.checked ? [...current, role] : current.filter(one => one !== role),
                  )
                }
              />
            ))}
          </div>
          <div className="mt-2">
            <InlineError>{errors.roles}</InlineError>
          </div>
        </fieldset>
        <InlineError>{errors.form}</InlineError>
        <div className="flex flex-wrap gap-3 border-t border-border pt-5">
          <Button type="submit" busy={busy}>
            {person ? 'Save the roles' : 'Add them'}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

function progress({ active, hasPassword, twoStep }) {
  if (!active) return { label: 'Switched off', tone: 'danger' }
  if (!hasPassword) return { label: 'Hasn’t chosen a password yet', tone: 'warning' }
  if (!twoStep) return { label: 'Hasn’t set up the app yet', tone: 'warning' }
  return { label: 'Active', tone: 'success' }
}

/** The people who look after the website, and what each may do. */
export default function LiveStaff({ me, onMessage }) {
  const { state, data, reload, setData } = useLoaded(getStaff)
  const [editing, setEditing] = useState(undefined)
  const [problem, setProblem] = useState('')
  const titleRef = useRef(null)

  if (state !== 'ready') return <Waiting state={state} onRetry={reload} />

  function saved(staff, message) {
    setData(({ staff: list }) => ({
      staff: list.some(one => one.id === staff.id)
        ? list.map(one => (one.id === staff.id ? staff : one))
        : [...list, staff],
    }))
    setEditing(undefined)
    onMessage(message)
    requestAnimationFrame(() => titleRef.current?.focus())
  }

  async function move(person, step, question, message) {
    if (question && !window.confirm(question)) return
    setProblem('')
    try {
      saved((await moveStaff(person.id, step)).staff, message)
    } catch (error) {
      setProblem(whatWentWrong(error))
      reload()
    }
  }

  return (
    <div className="grid gap-10">
      <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-5">
        <p className="max-w-2xl text-lg">
          Everyone who looks after the website has their own account, with a password and a code
          from an authenticator app.
        </p>
        <Button onClick={() => setEditing(null)}>
          <Icon icon={AddIcon} />
          Add someone
        </Button>
      </div>
      <InlineError>{problem}</InlineError>

      <section aria-labelledby="staff-title">
        <h2 id="staff-title" ref={titleRef} tabIndex={-1} className="text-3xl">
          Who has access
        </h2>
        <ul className="mt-4 divide-y divide-border border-y border-border">
          {data.staff.map(person => {
            const status = progress(person)
            const button = (text, onClick) => (
              <Button
                variant="secondary"
                size="sm"
                aria-label={`${text}: ${person.name}`}
                onClick={onClick}
              >
                {text}
              </Button>
            )
            return (
              <li key={person.id} className="flex flex-wrap items-start gap-x-6 gap-y-4 py-5">
                <div className="min-w-0 flex-1 basis-64">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="break-words text-lg">
                      {person.name}
                      {person.id === me.id && ' (you)'}
                    </h3>
                    <Badge tone={status.tone}>{status.label}</Badge>
                  </div>
                  <p className="mt-1 break-words text-ink-muted">{person.email}</p>
                  <p className="mt-1">{person.roles.map(role => roleLabels[role]).join(', ')}</p>
                </div>
                {person.id === me.id ? (
                  <p className="max-w-xs text-sm text-ink-muted">
                    Only another administrator can change your account.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {person.active && button('Change roles', () => setEditing(person))}
                    {person.active &&
                      !person.hasPassword &&
                      button('Send a new link', () =>
                        move(person, 'send-link', '', `We’ve sent ${person.name} a new link.`),
                      )}
                    {person.active &&
                      person.twoStep &&
                      button('Reset the app', () =>
                        move(
                          person,
                          'reset-two-step',
                          `Only do this if you have checked that it really is ${person.name} asking, by phone or in person. Reset their authenticator app?`,
                          `${person.name} sets up the app again at the next sign-in.`,
                        ),
                      )}
                    {person.active
                      ? button('Switch off', () =>
                          move(
                            person,
                            'deactivate',
                            `Switch off ${person.name}’s account? They are signed out straight away.`,
                            `${person.name}’s account is switched off.`,
                          ),
                        )
                      : button('Switch on', () =>
                          move(person, 'activate', '', `${person.name}’s account is on again.`),
                        )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      {editing !== undefined && (
        <StaffForm person={editing} onClose={() => setEditing(undefined)} onSaved={saved} />
      )}
    </div>
  )
}
