import { useEffect, useId, useRef, useState } from 'react'
import {
  AddIcon,
  Badge,
  Button,
  Dialog,
  DoneIcon,
  EditIcon,
  EmptyState,
  Field,
  Icon,
  InlineError,
  Input,
  Label,
  RemoveIcon,
  ShowIcon,
  StatusBanner,
} from '../../components/ui'
import { formatDate } from '../../lib/format'
import { getDisplayLabel, modules } from '../adminData'
import EditorField, { Thumbnail } from '../EditorField'
import {
  changeDraft,
  createDraft,
  deleteDraft,
  draftProblems,
  liveFields,
  moveRecord,
  serverProblems,
  toData,
  whatWentWrong,
  withdraw,
} from './adminApi'
import PhotoField from './PhotoField'
import ReasonDialog from './ReasonDialog'
import { isSingle, itemsOf, stateOf } from './records'

const labelOf = item => getDisplayLabel(item.values, item.moduleId)
const hasPhoto = moduleId => liveFields(moduleId).some(field => field.type === 'photo')

function Editor({ moduleId, item, onClose, onSaved }) {
  const config = modules[moduleId]
  const fields = liveFields(moduleId)
  const [values, setValues] = useState(() => ({ ...config.empty, ...item?.values }))
  const [problems, setProblems] = useState({})
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  const descriptionId = useId()
  const formRef = useRef(null)

  // The pop-up opens first, then the first field gets focus.
  useEffect(() => {
    formRef.current?.querySelector('input, textarea, select')?.focus()
  }, [])

  function change(key, value) {
    setValues(previous => ({ ...previous, [key]: value }))
    setProblems(previous => ({ ...previous, [key]: undefined }))
  }

  function show(found) {
    setProblems(found)
    const first = fields.find(field => found[field.key])
    if (first) {
      const input = document.getElementById(`admin-field-${first.key}`)
      // The photo box waits for the tick above it.
      if (input?.disabled) document.getElementById(`${input.id}-agreed`)?.focus()
      else input?.focus()
    }
    return Boolean(first)
  }

  async function save(event) {
    event.preventDefault()
    setFailure('')
    if (show(draftProblems(moduleId, values))) return
    setBusy(true)
    const data = toData(moduleId, values)
    try {
      const { record } = item?.record
        ? await changeDraft(item.record, data)
        : await createDraft(moduleId, data, item?.id)
      onSaved(record)
    } catch (error) {
      setBusy(false)
      if (!show(serverProblems(moduleId, error))) setFailure(whatWentWrong(error))
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={item ? `Edit ${config.singular}` : config.addLabel}
      descriptionId={descriptionId}
    >
      <form ref={formRef} onSubmit={save} noValidate className="grid gap-6 px-5 py-6 sm:px-6">
        <p id={descriptionId} className="text-ink-muted">
          Saving makes a draft. The website changes only when the draft is published.
        </p>
        {item?.record?.note && (
          <StatusBanner tone="warning" title="Sent back to you">
            {item.record.note}
          </StatusBanner>
        )}
        {fields.map(field => {
          const Control = field.type === 'photo' ? PhotoField : EditorField
          return (
            <Control
              key={field.key}
              field={field}
              value={values[field.key]}
              error={problems[field.key]}
              onChange={value => change(field.key, value)}
            />
          )
        })}
        <InlineError>{failure}</InlineError>
        <div className="flex flex-wrap gap-3 border-t border-border pt-5">
          <Button type="submit" busy={busy}>
            {!busy && <Icon icon={DoneIcon} />}
            Save draft
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

/** Everything the draft says, with the changed answers marked, before it goes on the website. */
function Review({ item, onPublish, onSendBack, onClose }) {
  const { moduleId, record, live } = item
  const [busy, setBusy] = useState(false)
  const changed = key => Boolean(live) && (live[key] ?? '') !== (record.draft[key] ?? '')
  const shown = liveFields(moduleId).filter(({ key }) => record.draft[key] || changed(key))

  return (
    <Dialog open onClose={onClose} title={`Check before publishing: ${labelOf(item)}`} size="wide">
      <div className="grid gap-6 px-5 py-6 sm:px-6">
        <p className="text-ink-muted">
          {live
            ? 'This is how it will read. The answers that change are marked.'
            : 'This is new on the website. Once you publish it, everyone can see it.'}
        </p>
        <dl className="divide-y divide-border border-y border-border">
          {shown.map(field => (
            <div key={field.key} className="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[13rem_1fr]">
              <dt className="font-bold">
                {field.label.replace(/ \(optional\)$/, '')}{' '}
                {changed(field.key) && <Badge tone="warning">Changed</Badge>}
              </dt>
              <dd className="min-w-0 whitespace-pre-line break-words">
                {!record.draft[field.key] && 'Taken out'}
                {record.draft[field.key] &&
                  (field.type === 'photo' ? (
                    <img
                      src={record.draft.image}
                      alt={record.draft.imageAlt ?? record.draft.alt ?? ''}
                      className="max-h-64 rounded-sm"
                    />
                  ) : (
                    record.draft[field.key]
                  ))}
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-3">
          <Button
            busy={busy}
            onClick={async () => {
              setBusy(true)
              await onPublish()
            }}
          >
            {!busy && <Icon icon={DoneIcon} />}
            Publish on the website
          </Button>
          {onSendBack && (
            <Button variant="secondary" onClick={onSendBack}>
              Send back with a reason
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Not now
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

function Row({ item, highlight, publisher, needsTwoPeople, open, run }) {
  const { record, moduleId } = item
  const label = labelOf(item)
  const submitted = record?.draftStatus === 'submitted'
  const mayPublish = publisher && (needsTwoPeople ? submitted && !record.needsSomeoneElse : true)
  const details = [
    ...modules[moduleId].summary(item.values),
    record && `Changed ${formatDate(record.updatedAt)}`,
  ].filter(Boolean)
  const action = (text, icon, onClick, className) => (
    <Button
      variant="secondary"
      size="sm"
      onClick={onClick}
      aria-label={`${text}: ${label}`}
      className={className}
    >
      {icon && <Icon icon={icon} />}
      {text}
    </Button>
  )
  const danger = 'border-danger text-danger hover:bg-danger hover:text-ink-inverse'

  return (
    <li>
      <div
        className={`-mx-3 flex flex-wrap items-start gap-x-5 gap-y-3 rounded-sm px-3 py-4 ${
          highlight ? 'just-changed' : ''
        }`}
      >
        {hasPhoto(moduleId) && <Thumbnail key={item.values.image} record={item.values} />}
        <div className="min-w-0 flex-1 basis-56">
          <h3 className="break-words text-lg">{label}</h3>
          <p className="mt-1 flex flex-wrap gap-2">
            {stateOf(item).map(state => (
              <Badge key={state.label} tone={state.tone}>
                {state.label}
              </Badge>
            ))}
          </p>
          {details.length > 0 && (
            <p className="mt-2 text-sm text-ink-muted">{details.join(' · ')}</p>
          )}
          {record?.note && <p className="mt-2 text-sm">Sent back: {record.note}</p>}
          {submitted && record.needsSomeoneElse && publisher && (
            <p className="mt-2 text-sm">You worked on this, so someone else has to approve it.</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {record?.draft &&
            mayPublish &&
            action('Check and publish', ShowIcon, () => open('review', item))}
          {record?.draftStatus === 'draft' &&
            !mayPublish &&
            action('Send for approval', DoneIcon, () =>
              run(
                item,
                () => moveRecord(record, 'submit'),
                'Sent for approval. Someone else checks it, then publishes it.',
              ),
            )}
          {action('Edit', EditIcon, () => open('edit', item))}
          {item.hidden &&
            publisher &&
            action('Put back', null, () =>
              run(item, () => moveRecord(record, 'restore'), 'It’s back on the website.'),
            )}
          {record?.draft &&
            action(
              'Delete draft',
              RemoveIcon,
              () => {
                if (!window.confirm(`Delete the draft of “${label}”? The website won’t change.`))
                  return
                run(item, () => deleteDraft(record), 'Draft deleted. The website hasn’t changed.')
              },
              danger,
            )}
          {item.live &&
            publisher &&
            !isSingle(moduleId) &&
            action('Take down', null, () => open('withdraw', item), danger)}
        </div>
      </div>
    </li>
  )
}

/** One section of the website: its list, and drafting, approving and taking down. */
export default function LiveContent({ moduleId, content, publisher, onMessage, onPublished }) {
  const config = modules[moduleId]
  const { records, needsTwoPeople, put, reload } = content
  const [search, setSearch] = useState('')
  // The pop-up that is open: { kind: edit | review | withdraw | send-back, item }.
  const [popUp, setPopUp] = useState(null)
  // The row changed last glows for a moment, so it is easy to find in the list.
  const [justChanged, setJustChanged] = useState(null)
  const [problem, setProblem] = useState('')
  const openerRef = useRef(null)
  const listTitleRef = useRef(null)
  const items = itemsOf(moduleId, records)
  const words = search.toLowerCase().trim()
  const shown = items.filter(item =>
    config.fields
      .map(field => item.values[field.key])
      .join(' ')
      .toLowerCase()
      .includes(words),
  )

  function open(kind, item = null) {
    if (!popUp) openerRef.current = document.activeElement
    setJustChanged(null)
    setProblem('')
    onMessage('')
    setPopUp({ kind, item })
  }

  function close() {
    setPopUp(null)
    const opener = openerRef.current
    requestAnimationFrame(() => {
      if (opener?.isConnected) opener.focus()
      else listTitleRef.current?.focus()
    })
  }

  function done(record, message) {
    put(record)
    setJustChanged(record.id)
    close()
    onMessage(message)
  }

  /** Does one thing to one item, then says how it went. */
  async function run(item, call, message, { publishes = false } = {}) {
    setProblem('')
    onMessage('')
    try {
      const answer = await call()
      if (answer) done(answer.record, message)
      else {
        await reload()
        close()
        onMessage(message)
      }
      if (publishes || item.hidden) onPublished()
    } catch (error) {
      close()
      setProblem(whatWentWrong(error))
      if (['conflict', 'not_found'].includes(error?.code)) reload()
    }
  }

  const { kind, item } = popUp ?? {}
  return (
    <div className="grid gap-10">
      <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-5">
        <div className="max-w-2xl">
          <p className="text-lg">{config.description}</p>
          {config.note && <p className="mt-3 text-ink-muted">{config.note}</p>}
        </div>
        {config.addLabel && (
          <Button onClick={() => open('edit')}>
            <Icon icon={AddIcon} />
            {config.addLabel}
          </Button>
        )}
      </div>
      <InlineError>{problem}</InlineError>

      <section aria-labelledby={`${moduleId}-list-title`}>
        <h2 id={`${moduleId}-list-title`} ref={listTitleRef} tabIndex={-1} className="text-3xl">
          {config.listTitle}
        </h2>
        {items.length > 5 && (
          <>
            <Field className="mt-5 max-w-sm">
              <Label htmlFor={`${moduleId}-search`}>Search</Label>
              <Input
                id={`${moduleId}-search`}
                type="search"
                value={search}
                onChange={event => setSearch(event.target.value)}
              />
            </Field>
            <p className="mt-4 text-sm text-ink-muted" aria-live="polite">
              Showing {shown.length} of {items.length}
            </p>
          </>
        )}
        {shown.length > 0 ? (
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {shown.map(entry => (
              <Row
                key={entry.id}
                item={entry}
                highlight={entry.id === justChanged}
                publisher={publisher}
                needsTwoPeople={needsTwoPeople}
                open={open}
                run={run}
              />
            ))}
          </ul>
        ) : (
          <EmptyState
            className="mt-5"
            title={items.length ? 'Nothing matches' : config.none.title}
            copy={items.length ? 'Try a different word.' : 'Add the first one.'}
          />
        )}
      </section>

      {kind === 'edit' && (
        <Editor
          key={item?.id ?? 'new'}
          moduleId={moduleId}
          item={item}
          onClose={close}
          onSaved={record => done(record, 'Draft saved. The website hasn’t changed yet.')}
        />
      )}
      {kind === 'review' && (
        <Review
          item={item}
          onClose={close}
          onPublish={() =>
            run(item, () => moveRecord(item.record, 'approve'), 'Published. It’s on the website.', {
              publishes: true,
            })
          }
          onSendBack={
            item.record.draftStatus === 'submitted' ? () => open('send-back', item) : undefined
          }
        />
      )}
      {kind === 'send-back' && (
        <ReasonDialog
          title="Send it back"
          label="What needs to change?"
          action="Send back"
          onClose={close}
          onConfirm={reason =>
            run(item, () => moveRecord(item.record, 'send-back', { reason }), 'Sent back.')
          }
        />
      )}
      {kind === 'withdraw' && (
        <ReasonDialog
          title={`Take down “${labelOf(item)}”`}
          label="Why are you taking it down?"
          action="Take it off the website"
          onClose={close}
          onConfirm={reason =>
            run(
              item,
              () => withdraw(moduleId, item.id, reason, labelOf(item)),
              'Taken off the website. You can put it back from this list.',
              { publishes: true },
            )
          }
        >
          <p className="text-ink-muted">
            It disappears from the website straight away. Nothing is deleted, so you can put it
            back. The reason goes in the activity log.
          </p>
        </ReasonDialog>
      )}
    </div>
  )
}
