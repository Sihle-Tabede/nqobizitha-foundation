import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Button,
  ButtonLink,
  Checkbox,
  ErrorSummary,
  Field,
  HelperText,
  InlineError,
  Input,
  Label,
  PageHeader,
  Radio,
  Section,
  Select,
  StatusBanner,
  Textarea,
  TextLink,
} from '../components/ui'
import {
  awardCategories2026,
  getAwardCategory2026,
  nomineeLabelForKind,
} from '@shared/awardCategories2026.js'
import * as accounts from '../lib/accounts'
import { ACCOUNTS_OPEN } from '../lib/accountsOpen'
import { formatDate } from '../lib/format'
import { NOMINATION_LIMITS } from '@shared/nominationRules.js'

const emptyDraft = {
  category: '',
  nominating: 'other',
  nomineeName: '',
  nomineeCommunity: '',
  nomineeRole: '',
  reason: '',
  agreesToReview: false,
}

// The questions follow who is being nominated: someone else, you, or a business, event or brand.
const questions = {
  other: {
    name: 'Their name',
    nameHint: 'The name people know them by.',
    role: 'What do they do?',
    roleHint: 'Their job, business, music, sport or community work.',
    reason: 'Why do they deserve this award?',
    reasonHint: 'Tell us about something they did and who it helped.',
  },
  self: {
    name: 'Your name',
    nameHint: 'The name people know you by.',
    role: 'What do you do?',
    roleHint: 'Your job, business, music, sport or community work.',
    reason: 'Why do you deserve this award?',
    reasonHint: 'Tell us about something you did and who it helped.',
  },
  group: {
    nameHint: 'The name people know it by.',
    role: 'What is it known for?',
    roleHint: 'What it sells, makes, runs or does for people.',
    reason: 'Why does it deserve this award?',
    reasonHint: 'Tell us about something it did and who it helped.',
  },
}

// Same order as on the page, so the list of problems follows the form.
const fieldIds = {
  category: 'nomination-category',
  nomineeName: 'nominee-name',
  nomineeCommunity: 'nominee-area',
  nomineeRole: 'nominee-role',
  reason: 'nominee-reason',
  requirements: 'requirement-0',
  agreesToReview: 'nomination-understood',
}

const messages = {
  category: 'Choose a category.',
  nomineeName: 'Enter a name that is at least 3 letters long.',
  nomineeCommunity: 'Enter an area or community.',
  nomineeRole: 'Tell us in a few words.',
  reason: 'Tell us a little more. We need at least 40 characters.',
  requirements: 'Read each rule and tick it.',
  agreesToReview: 'Tick this box to carry on.',
}

// The API's names for the form's fields, where they differ.
const apiFields = { categoryNumber: 'category', requirementsConfirmed: 'requirements' }

const isBetween = (text, [min, max]) => text.trim().length >= min && text.trim().length <= max

function findErrors(draft, category, checked) {
  const errors = {}
  if (!category) errors.category = messages.category
  for (const name of ['nomineeName', 'nomineeCommunity', 'nomineeRole', 'reason']) {
    if (!isBetween(draft[name], NOMINATION_LIMITS[name])) errors[name] = messages[name]
  }
  if (category && checked.length < category.requirements.length) {
    errors.requirements = messages.requirements
  }
  if (!draft.agreesToReview) errors.agreesToReview = messages.agreesToReview
  return errors
}

/**
 * Whether nominations are open, as the API says: practice (accounts closed), checking, open,
 * closed or unreachable. Only "open" sends anything.
 */
function useNominationWindow() {
  const [live, setLive] = useState({ state: ACCOUNTS_OPEN ? 'checking' : 'practice' })
  const check = useCallback(async () => {
    try {
      const answer = await accounts.getNominationWindow()
      setLive({ ...answer, state: answer.open ? 'open' : 'closed' })
    } catch {
      setLive({ state: 'unreachable' })
    }
  }, [])
  useEffect(() => {
    if (ACCOUNTS_OPEN) check()
  }, [check])
  return [live, setLive]
}

function WindowBanner({ live }) {
  if (live.state === 'checking') {
    return (
      <p role="status" className="mb-10 text-ink-muted">
        Checking whether nominations are open…
      </p>
    )
  }
  if (live.state === 'open') {
    return (
      <StatusBanner tone="info" title="Nominations are open" className="mb-10">
        Send yours by {formatDate(live.closesAt, { month: 'long' })}. Please leave out phone
        numbers, ID numbers and other private details.
      </StatusBanner>
    )
  }
  const ended = live.closesAt && Date.parse(live.closesAt) <= Date.now()
  const title = {
    practice: 'This is a practice form',
    closed: ended ? 'Nominations have closed' : 'Nominations aren’t open yet',
    unreachable: 'We can’t check whether nominations are open',
  }[live.state]
  return (
    <StatusBanner title={title} className="mb-10">
      {live.state === 'practice'
        ? 'Nominations aren’t open on this website, and nothing you type is sent or saved.'
        : 'You can fill in the form to see what we’ll ask, but nothing is sent or saved.'}{' '}
      Please leave out phone numbers, ID numbers and other private details.
    </StatusBanner>
  )
}

export default function Nominate() {
  const [params] = useSearchParams()
  const requested = getAwardCategory2026(params.get('category'))
  const [draft, setDraft] = useState(() => ({
    ...emptyDraft,
    category: requested ? String(requested.number) : '',
  }))
  const [checked, setChecked] = useState([])
  const [errors, setErrors] = useState({})
  const [review, setReview] = useState(false)
  // Whether the review has been shown at least once (so the form is coming back).
  const [reviewed, setReviewed] = useState(false)
  const [live, setLive] = useNominationWindow()
  const sending = live.state === 'open'
  const [busy, setBusy] = useState(false)
  const [sendProblem, setSendProblem] = useState('')
  const [sent, setSent] = useState(null)
  // One key per nomination: sending it again after a lost answer doesn't make a second one.
  const keyRef = useRef(null)
  const headingRef = useRef(null)
  const summaryRef = useRef(null)
  const sendProblemRef = useRef(null)
  const category = useMemo(() => getAwardCategory2026(draft.category), [draft.category])
  const isPerson = !category || category.kind === 'person'
  const nomineeType = category ? nomineeLabelForKind(category.kind) : 'Person'
  const ask = isPerson
    ? questions[draft.nominating]
    : { ...questions.group, name: `${nomineeType} name` }
  const nominatingLabels = isPerson
    ? { other: 'Someone else', self: 'Myself' }
    : {
        other: `Another ${nomineeType.toLowerCase()}`,
        self: `My own ${nomineeType.toLowerCase()}`,
      }

  function clearError(name) {
    setErrors(current => ({ ...current, [name]: undefined }))
  }

  function update(name, value) {
    setDraft(previous => ({ ...previous, [name]: value }))
    clearError(name)
  }

  function changeCategory(value) {
    setDraft(previous => ({
      ...previous,
      category: value,
      nominating: 'other',
      nomineeName: '',
      nomineeRole: '',
    }))
    setChecked([])
    setErrors({})
  }

  function toggleRequirement(index, isChecked) {
    setChecked(current =>
      isChecked ? [...current, index] : current.filter(value => value !== index),
    )
    clearError('requirements')
  }

  function focusHeading() {
    requestAnimationFrame(() => headingRef.current?.focus())
  }

  function submit(event) {
    event.preventDefault()
    const found = findErrors(draft, category, checked)
    setErrors(found)
    if (Object.keys(fieldIds).some(name => found[name])) {
      // The list of problems appears at the top of the form: take the reader there.
      requestAnimationFrame(() => summaryRef.current?.focus())
      return
    }
    setReview(true)
    setReviewed(true)
    focusHeading()
  }

  function editAgain() {
    setReview(false)
    setSendProblem('')
    keyRef.current = null
    focusHeading()
  }

  function restart() {
    setReview(false)
    setSent(null)
    setSendProblem('')
    keyRef.current = null
    setChecked([])
    setErrors({})
    setDraft({ ...emptyDraft, category: draft.category })
    focusHeading()
  }

  async function send() {
    setBusy(true)
    setSendProblem('')
    keyRef.current ??= accounts.newRequestKey()
    try {
      const answer = await accounts.sendNomination(
        {
          categoryNumber: category.number,
          nominating: draft.nominating,
          nomineeName: draft.nomineeName.trim(),
          nomineeCommunity: draft.nomineeCommunity.trim(),
          nomineeRole: draft.nomineeRole.trim(),
          reason: draft.reason.trim(),
          requirementsConfirmed: [...checked].sort((a, b) => a - b),
          agreesToReview: draft.agreesToReview,
        },
        keyRef.current,
      )
      keyRef.current = null
      setSent(answer.nomination)
      focusHeading()
    } catch (error) {
      if (error.code === 'nominations_closed') setLive(current => ({ ...current, state: 'closed' }))
      const fields = Object.keys(error.fields ?? {}).map(name => apiFields[name] ?? name)
      if (fields.some(name => messages[name])) {
        // The form needs changing: go back to it, with the problems marked.
        setErrors(Object.fromEntries(fields.map(name => [name, messages[name]])))
        setReview(false)
        keyRef.current = null
        requestAnimationFrame(() => summaryRef.current?.focus())
      } else {
        setSendProblem(accounts.problemMessage(error))
        requestAnimationFrame(() => sendProblemRef.current?.focus())
      }
    } finally {
      setBusy(false)
    }
  }

  // Ties a field to its hint and, when there is one, its error message.
  function describe(name, hasHint) {
    const id = fieldIds[name]
    const described = [hasHint && `${id}-hint`, errors[name] && `${id}-error`].filter(Boolean)
    return {
      id,
      required: true,
      invalid: Boolean(errors[name]),
      'aria-describedby': described.join(' ') || undefined,
    }
  }

  return (
    <>
      <PageHeader
        title="Nominate someone"
        intro="Choose a category, tell us who they are, and say why they deserve a thank-you."
        breadcrumbs={[{ label: 'Awards', to: '/awards' }, { label: 'Nominate someone' }]}
      />
      <Section>
        <div className="max-w-3xl">
          <WindowBanner live={live} />

          {sent ? (
            <div className="rise-in">
              <h2 ref={headingRef} tabIndex={-1} className="section-title">
                Thank you. We’ve received your nomination
              </h2>
              <p className="section-copy">
                Your reference is <strong className="text-ink">{sent.reference}</strong>. We’ve
                emailed it to you too, and we’ll let you know when the organisers have looked at it.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink to="/account/nominations">See your nominations</ButtonLink>
                <Button variant="secondary" onClick={restart}>
                  Nominate someone else
                </Button>
              </div>
            </div>
          ) : review ? (
            <div className="rise-in">
              <h2 ref={headingRef} tabIndex={-1} className="section-title">
                Check what you wrote
              </h2>
              <p className="section-copy">
                {sending
                  ? 'Nothing has been sent yet. Check your answers, then send them.'
                  : 'This has not been sent to anyone.'}
              </p>
              {sendProblem && (
                <div className="mt-6">
                  <ErrorSummary
                    ref={sendProblemRef}
                    title="We couldn’t send your nomination"
                    problems={[{ message: sendProblem }]}
                  />
                </div>
              )}
              <dl className="mt-6 divide-y divide-border border-y border-border">
                {[
                  ['Award category', `${category.number}. ${category.title}`],
                  ['Who are you nominating?', nominatingLabels[draft.nominating]],
                  [ask.name, draft.nomineeName.trim()],
                  ['Area or community', draft.nomineeCommunity.trim()],
                  [ask.role, draft.nomineeRole.trim()],
                  [ask.reason, draft.reason.trim()],
                  ['Rules', 'You ticked every rule. The organisers would still check them.'],
                ].map(([label, value]) => (
                  <div className="grid gap-1 py-4 sm:grid-cols-[13rem_1fr]" key={label}>
                    <dt className="text-ink-muted">{label}</dt>
                    <dd className="min-w-0 break-words">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-7 flex flex-wrap gap-3">
                {sending && (
                  <Button onClick={send} disabled={busy}>
                    {busy ? 'Sending…' : 'Send my nomination'}
                  </Button>
                )}
                <Button variant={sending ? 'secondary' : 'primary'} onClick={editAgain}>
                  Change something
                </Button>
                <Button variant="secondary" onClick={restart}>
                  Start again
                </Button>
              </div>
            </div>
          ) : (
            // Back from the review, the form rises into place. The first time, the page already does.
            <form onSubmit={submit} noValidate className={reviewed ? 'rise-in' : undefined}>
              <ErrorSummary
                ref={summaryRef}
                problems={Object.keys(fieldIds)
                  .filter(name => errors[name])
                  .map(name => ({ id: fieldIds[name], message: errors[name] }))}
              />
              <h2 ref={headingRef} tabIndex={-1} className="section-title">
                About the nominee
              </h2>
              <p className="section-copy">We need an answer to every question.</p>

              <div className="mt-8 grid gap-8">
                <Field>
                  <Label htmlFor={fieldIds.category}>Award category</Label>
                  <Select
                    {...describe('category')}
                    value={draft.category}
                    onChange={event => changeCategory(event.target.value)}
                  >
                    <option value="">Choose a category</option>
                    {awardCategories2026.map(item => (
                      <option key={item.number} value={String(item.number)}>
                        {item.number}. {item.title}
                      </option>
                    ))}
                  </Select>
                  <InlineError id={`${fieldIds.category}-error`} announce={false}>
                    {errors.category}
                  </InlineError>
                </Field>

                <fieldset>
                  <legend className="label">Who are you nominating?</legend>
                  <div className="mt-2 grid gap-3 sm:grid-cols-2">
                    <Radio
                      id="nominating-other"
                      name="nomination-type"
                      label={nominatingLabels.other}
                      checked={draft.nominating === 'other'}
                      onChange={() => update('nominating', 'other')}
                    />
                    <Radio
                      id="nominating-self"
                      name="nomination-type"
                      label={nominatingLabels.self}
                      checked={draft.nominating === 'self'}
                      onChange={() => update('nominating', 'self')}
                    />
                  </div>
                </fieldset>

                <div className="grid gap-8 sm:grid-cols-2 sm:gap-6">
                  <Field>
                    <Label htmlFor={fieldIds.nomineeName}>{ask.name}</Label>
                    <HelperText id={`${fieldIds.nomineeName}-hint`}>{ask.nameHint}</HelperText>
                    <Input
                      {...describe('nomineeName', true)}
                      autoComplete="off"
                      maxLength={100}
                      value={draft.nomineeName}
                      onChange={event => update('nomineeName', event.target.value)}
                    />
                    <InlineError id={`${fieldIds.nomineeName}-error`} announce={false}>
                      {errors.nomineeName}
                    </InlineError>
                  </Field>
                  <Field>
                    <Label htmlFor={fieldIds.nomineeCommunity}>Area or community</Label>
                    <HelperText id={`${fieldIds.nomineeCommunity}-hint`}>
                      In or around uPhongolo. No street address.
                    </HelperText>
                    <Input
                      {...describe('nomineeCommunity', true)}
                      autoComplete="off"
                      maxLength={100}
                      value={draft.nomineeCommunity}
                      onChange={event => update('nomineeCommunity', event.target.value)}
                    />
                    <InlineError id={`${fieldIds.nomineeCommunity}-error`} announce={false}>
                      {errors.nomineeCommunity}
                    </InlineError>
                  </Field>
                </div>

                <Field>
                  <Label htmlFor={fieldIds.nomineeRole}>{ask.role}</Label>
                  <HelperText id={`${fieldIds.nomineeRole}-hint`}>{ask.roleHint}</HelperText>
                  <Input
                    {...describe('nomineeRole', true)}
                    autoComplete="off"
                    maxLength={120}
                    value={draft.nomineeRole}
                    onChange={event => update('nomineeRole', event.target.value)}
                  />
                  <InlineError id={`${fieldIds.nomineeRole}-error`} announce={false}>
                    {errors.nomineeRole}
                  </InlineError>
                </Field>

                <Field>
                  <Label htmlFor={fieldIds.reason}>{ask.reason}</Label>
                  <HelperText id={`${fieldIds.reason}-hint`}>
                    {ask.reasonHint} Use 40 to 600 characters.
                  </HelperText>
                  <Textarea
                    {...describe('reason', true)}
                    maxLength={600}
                    value={draft.reason}
                    onChange={event => update('reason', event.target.value)}
                  />
                  <p className="text-sm tabular-nums text-ink-muted">
                    {draft.reason.trim().length} of 600
                  </p>
                  <InlineError id={`${fieldIds.reason}-error`} announce={false}>
                    {errors.reason}
                  </InlineError>
                </Field>

                {category && (
                  <fieldset
                    aria-describedby={errors.requirements ? 'requirements-error' : undefined}
                  >
                    <legend className="label">Rules for {category.title}</legend>
                    <p className="mt-1 text-sm text-ink-muted">
                      Tick each one if it is true as far as you know. These rules are a draft.
                    </p>
                    <div className="mt-3 grid gap-2">
                      {category.requirements.map((requirement, index) => (
                        <Checkbox
                          key={requirement}
                          id={`requirement-${index}`}
                          label={requirement}
                          checked={checked.includes(index)}
                          onChange={event => toggleRequirement(index, event.target.checked)}
                        />
                      ))}
                    </div>
                    <p className="mt-2 text-sm text-ink-muted" aria-live="polite">
                      {checked.length} of {category.requirements.length} ticked
                    </p>
                    <InlineError id="requirements-error" announce={false}>
                      {errors.requirements}
                    </InlineError>
                  </fieldset>
                )}

                <Field>
                  <Checkbox
                    id={fieldIds.agreesToReview}
                    label={
                      sending
                        ? 'I understand the organisers will check this nomination against the rules before it goes any further.'
                        : live.state === 'practice'
                          ? 'I know this is a practice form and nothing will be sent.'
                          : 'I understand nothing is sent until nominations open.'
                    }
                    checked={draft.agreesToReview}
                    aria-invalid={Boolean(errors.agreesToReview) || undefined}
                    aria-describedby={errors.agreesToReview ? 'understood-error' : undefined}
                    onChange={event => update('agreesToReview', event.target.checked)}
                  />
                  <InlineError id="understood-error" announce={false}>
                    {errors.agreesToReview}
                  </InlineError>
                </Field>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                  <Button type="submit">Check my nomination</Button>
                  <TextLink to="/awards" back>
                    Back to the awards
                  </TextLink>
                </div>
              </div>
            </form>
          )}
        </div>
      </Section>
    </>
  )
}
