import { useState } from 'react'
import { nominationStatus } from '../../pages/account/useMyNominations'
import {
  Badge,
  Button,
  EmptyState,
  FactList,
  Field,
  HelperText,
  InlineError,
  Input,
  Label,
  Select,
} from '../../components/ui'
import { getNominationWindow } from '../../lib/accounts'
import { formatDate } from '../../lib/format'
import { when } from '../sections'
import { decideNomination, getNominations, setNominationWindow, whatWentWrong } from './adminApi'
import ReasonDialog from './ReasonDialog'
import { useLoaded } from './useLoaded'
import Waiting from './Waiting'

// The day boxes hold whole days in South African time: from the start of one to the end of the other.
const dayOf = iso =>
  iso
    ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Johannesburg' }).format(new Date(iso))
    : ''
const startOf = day => new Date(`${day}T00:00:00+02:00`).toISOString()
const endOf = day => new Date(`${day}T23:59:59+02:00`).toISOString()

function WindowForm({ current, onSaved }) {
  const [opens, setOpens] = useState(dayOf(current.opensAt))
  const [closes, setCloses] = useState(dayOf(current.closesAt))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function save(opensAt, closesAt, message) {
    setBusy(true)
    setError('')
    try {
      onSaved(await setNominationWindow(opensAt, closesAt), message)
    } catch (failure) {
      setError(whatWentWrong(failure))
    }
    setBusy(false)
  }

  function submit(event) {
    event.preventDefault()
    if (!opens || !closes) setError('Choose both days.')
    else if (closes < opens) setError('The last day has to be on or after the first day.')
    else save(startOf(opens), endOf(closes), 'The nomination dates are saved.')
  }

  const describedBy = error ? 'window-error' : undefined
  return (
    <form onSubmit={submit} noValidate className="mt-6 grid max-w-xl gap-5 sm:grid-cols-2">
      <Field>
        <Label htmlFor="window-opens">First day</Label>
        <Input
          id="window-opens"
          type="date"
          value={opens}
          aria-describedby={describedBy}
          onChange={event => setOpens(event.target.value)}
        />
      </Field>
      <Field>
        <Label htmlFor="window-closes">Last day</Label>
        <Input
          id="window-closes"
          type="date"
          value={closes}
          aria-describedby={describedBy}
          onChange={event => setCloses(event.target.value)}
        />
      </Field>
      <div className="sm:col-span-2">
        <InlineError id="window-error">{error}</InlineError>
      </div>
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <Button type="submit" busy={busy}>
          Save the dates
        </Button>
        {current.opensAt && (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => {
              if (window.confirm('Close nominations now, and clear the dates?'))
                save(null, null, 'Nominations are closed.')
            }}
          >
            Close nominations
          </Button>
        )}
      </div>
    </form>
  )
}

function Nomination({ item, onDecide }) {
  const status = nominationStatus[item.status]
  const open = ['received', 'in_review'].includes(item.status)
  return (
    <li className="py-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h3 className="break-words text-xl">{item.nomineeName}</h3>
        <Badge tone={status?.tone}>{status?.label ?? item.status}</Badge>
      </div>
      <FactList
        className="mt-4"
        facts={[
          ['Category', item.categoryTitle ?? item.categoryNumber],
          ['Community', item.nomineeCommunity],
          ['What they do', item.nomineeRole],
          ['Nominated', item.nominating === 'self' ? 'By themselves' : 'By someone else'],
          ['Sent', when(item.sentAt)],
          ['Reference', item.reference],
        ]}
      />
      <p className="mt-4 max-w-3xl whitespace-pre-line break-words">{item.reason}</p>
      {item.decisionReason && (
        <p className="mt-3 text-ink-muted">Reason for the decision: {item.decisionReason}</p>
      )}
      {open && (
        <div className="mt-5 flex flex-wrap gap-3">
          <Button
            size="sm"
            aria-label={`Accept ${item.nomineeName}`}
            onClick={() => onDecide(item, 'accept')}
          >
            Accept
          </Button>
          <Button
            size="sm"
            variant="secondary"
            aria-label={`Decline ${item.nomineeName}`}
            onClick={() => onDecide(item, 'decline')}
          >
            Decline
          </Button>
        </div>
      )}
    </li>
  )
}

/** When nominations are open, and the ones people have sent. */
export default function LiveNominations({ mayDecide, maySetDates, onMessage }) {
  const dates = useLoaded(getNominationWindow)
  const list = useLoaded(mayDecide ? getNominations : null)
  const [show, setShow] = useState('received')
  const [deciding, setDeciding] = useState(null)
  const [problem, setProblem] = useState('')
  const all = list.data?.nominations ?? []
  const shown = show === 'all' ? all : all.filter(item => item.status === show)

  async function decide(reason) {
    const { item, decision } = deciding
    setProblem('')
    try {
      await decideNomination(item.id, decision, reason)
      onMessage(`${item.nomineeName}: ${decision === 'accept' ? 'accepted' : 'not accepted'}.`)
    } catch (error) {
      setProblem(
        error?.code === 'forbidden'
          ? 'You sent this nomination yourself, so someone else has to decide.'
          : whatWentWrong(error),
      )
    }
    setDeciding(null)
    list.reload()
  }

  return (
    <div className="grid gap-14">
      <section aria-labelledby="window-title">
        <h2 id="window-title" className="text-3xl">
          When people can nominate
        </h2>
        {dates.state !== 'ready' ? (
          <div className="mt-5">
            <Waiting state={dates.state} onRetry={dates.reload} />
          </div>
        ) : (
          <>
            <p className="mt-3 text-lg">
              {dates.data.open && `Nominations are open until ${formatDate(dates.data.closesAt)}.`}
              {!dates.data.open &&
                (dates.data.opensAt && new Date(dates.data.opensAt) > new Date()
                  ? `Nominations are closed. They open on ${formatDate(dates.data.opensAt)}.`
                  : 'Nominations are closed.')}
            </p>
            {maySetDates && (
              <WindowForm
                key={`${dates.data.opensAt}${dates.data.closesAt}`}
                current={dates.data}
                onSaved={(saved, message) => {
                  dates.setData(() => saved)
                  onMessage(message)
                }}
              />
            )}
          </>
        )}
      </section>

      <section aria-labelledby="nominations-title">
        <h2 id="nominations-title" className="text-3xl">
          Nominations people sent
        </h2>
        {!mayDecide && (
          <p className="mt-3 max-w-2xl text-ink-muted">
            They are private, so only awards officers and approvers can read them.
          </p>
        )}
        {mayDecide && list.state !== 'ready' && (
          <div className="mt-5">
            <Waiting state={list.state} onRetry={list.reload} />
          </div>
        )}
        {mayDecide && list.state === 'ready' && (
          <>
            <Field className="mt-5 max-w-sm">
              <Label htmlFor="nominations-show">Show</Label>
              <Select
                id="nominations-show"
                value={show}
                onChange={event => setShow(event.target.value)}
              >
                <option value="all">Everything</option>
                {Object.entries(nominationStatus).map(([key, { label }]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </Select>
              <HelperText>The person who sent it sees your decision, and why.</HelperText>
            </Field>
            <p className="mt-4 text-sm text-ink-muted" aria-live="polite">
              Showing {shown.length} of {all.length}
            </p>
            <InlineError>{problem}</InlineError>
            {shown.length ? (
              <ul className="mt-3 divide-y divide-border border-y border-border">
                {shown.map(item => (
                  <Nomination
                    key={item.id}
                    item={item}
                    onDecide={(one, decision) => setDeciding({ item: one, decision })}
                  />
                ))}
              </ul>
            ) : (
              <EmptyState
                className="mt-5"
                title={all.length ? 'None of these' : 'No nominations yet'}
                copy={
                  all.length
                    ? 'Choose Everything to see the others.'
                    : 'They show here as people send them.'
                }
              />
            )}
          </>
        )}
      </section>

      {deciding && (
        <ReasonDialog
          key={deciding.item.id}
          title={`${deciding.decision === 'accept' ? 'Accept' : 'Decline'} ${deciding.item.nomineeName}`}
          label={deciding.decision === 'accept' ? 'A note (optional)' : 'Why not?'}
          optional={deciding.decision === 'accept'}
          action={
            deciding.decision === 'accept' ? 'Accept the nomination' : 'Decline the nomination'
          }
          onClose={() => setDeciding(null)}
          onConfirm={decide}
        />
      )}
    </div>
  )
}
