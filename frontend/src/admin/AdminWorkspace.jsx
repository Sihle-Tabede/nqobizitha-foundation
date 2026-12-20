import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  AddIcon,
  Badge,
  Button,
  DetailList,
  Dialog,
  DoneIcon,
  DownloadIcon,
  EditIcon,
  EmptyState,
  FactList,
  Field,
  Icon,
  Input,
  Label,
  LinkList,
  RemoveIcon,
  Select,
  StartAgainIcon,
  StatusBanner,
  TextLink,
} from '../components/ui'
import AdminShell from './AdminShell'
import EditorField, { Thumbnail } from './EditorField'
import { menuFor, pathFor, sectionAt, sectionLabel, sections, when } from './sections'
import {
  ADMIN_DATA_VERSION,
  ADMIN_STORAGE_KEY,
  cleanLocalContent,
  comingUp,
  currentWebsiteHighlights,
  findProblems,
  getDisplayLabel,
  initialContent,
  modules,
  stageLabels,
} from './adminData'
import AdminElections from './AdminElections'
import { uiStrings } from '../content/ui-strings'
import { useAuth } from '../context/Auth'
import { readActivity, recordActivity } from '../lib/activityLog'
import { formatDate } from '../lib/format'
import { canOpenSection } from '../lib/roles'
import { readStorage, writeStorage } from '../lib/storage'

const beforeLaunch = [
  {
    title: 'Proper sign-in',
    copy: 'Everyone gets their own login with a second check, and only some people can publish.',
  },
  {
    title: 'A second pair of eyes',
    copy: 'Changes are drafted, checked by someone else, then published, with a record of who did what.',
  },
  {
    title: 'Safe photo uploads',
    copy: 'Size limits, virus checks, and a record of who agreed to be in each photo.',
  },
  {
    title: 'Looking after people’s information',
    copy: 'Following POPIA: who can see what, how long we keep it, backups, and a log of changes.',
  },
]

function loadWorkspace() {
  const { value } = readStorage(ADMIN_STORAGE_KEY, {
    fallback: initialContent,
    validate: value => Boolean(cleanLocalContent(value)),
  })
  return cleanLocalContent(value) || initialContent
}

function useLocalWorkspace() {
  const [content, setContent] = useState(loadWorkspace)
  const [storageWarning, setStorageWarning] = useState('')
  useEffect(() => {
    const result = writeStorage(
      ADMIN_STORAGE_KEY,
      { version: ADMIN_DATA_VERSION, content },
      { maxLength: 150000 },
    )
    setStorageWarning(result.ok ? '' : uiStrings.storage.workspaceSaveFailed)
  }, [content])
  return { content, setContent, storageWarning }
}

function useActivityLog() {
  const [entries, setEntries] = useState(readActivity)
  const record = useCallback(entry => setEntries(recordActivity(entry)), [])
  return { entries, record }
}

/** One line per thing done, newest first. */
function ActivityList({ entries, className = '' }) {
  return (
    <ol className={`divide-y divide-border border-y border-border ${className}`}>
      {entries.map((entry, index) => (
        <li key={`${entry.at}-${index}`} className="py-3">
          <p className="break-words">
            <span className="font-bold">{entry.text}</span>
            {entry.detail && `: ${entry.detail}`}
          </p>
          <p className="text-sm text-ink-muted">
            {sectionLabel(entry.section)} · {when(entry.at)}
          </p>
        </li>
      ))}
    </ol>
  )
}

function Overview({ groups, content, activity }) {
  const drafts = Object.values(content)
    .flat()
    .filter(item => item.stage === 'Draft')
  const dates = comingUp(content).slice(0, 5)
  const lists = Object.entries(modules).filter(([key]) => key !== 'foundation')

  return (
    <div className="grid gap-12 xl:grid-cols-[2fr_1fr] xl:gap-14">
      <div className="grid content-start gap-12">
        {groups.slice(1).map(group => (
          <section key={group.title} aria-labelledby={`admin-group-${group.keys[0]}`}>
            <h2 id={`admin-group-${group.keys[0]}`} className="text-3xl">
              {group.title}
            </h2>
            <LinkList
              className="mt-5"
              items={group.keys.map(key => ({
                title: sections[key].label,
                copy: sections[key].copy,
                to: pathFor(key),
              }))}
            />
          </section>
        ))}
      </div>

      <div className="grid content-start gap-12">
        <section aria-labelledby="admin-counts-title">
          <h2 id="admin-counts-title" className="text-2xl">
            In this browser
          </h2>
          <FactList
            className="mt-4"
            facts={[
              ['Drafts you have saved', drafts.length],
              ...lists.map(([key, config]) => [config.label, content[key].length]),
            ]}
          />
        </section>

        <section aria-labelledby="admin-dates-title">
          <h2 id="admin-dates-title" className="text-2xl">
            Coming up
          </h2>
          {dates.length ? (
            <ul className="mt-4 divide-y divide-border border-y border-border">
              {dates.map(item => (
                <li key={`${item.where}-${item.id}`} className="py-3">
                  <p className="font-bold">{item.title}</p>
                  <p className="text-sm text-ink-muted">
                    {formatDate(item.date)} · {item.where}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-ink-muted">
              Nothing with a date is coming up. When an event’s day is set, give it a date and it
              shows here.
            </p>
          )}
        </section>

        <section aria-labelledby="admin-recent-title">
          <h2 id="admin-recent-title" className="text-2xl">
            Recently
          </h2>
          {activity.length ? (
            <ActivityList className="mt-4" entries={activity.slice(0, 5)} />
          ) : (
            <p className="mt-3 text-ink-muted">
              Nothing yet. When you save or change something, it shows up here.
            </p>
          )}
          <p className="mt-3">
            <TextLink to={pathFor('activity')}>See the whole activity log</TextLink>
          </p>
        </section>
      </div>
    </div>
  )
}

function Editor({ moduleId, existing, onClose, onSave }) {
  const config = modules[moduleId]
  const [values, setValues] = useState(() => (existing ? { ...existing } : { ...config.empty }))
  const [problems, setProblems] = useState({})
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

  function save(event) {
    event.preventDefault()
    const found = findProblems(values, moduleId)
    setProblems(found)
    const first = config.fields.find(field => found[field.key])
    if (first) {
      document.getElementById(`admin-field-${first.key}`)?.focus()
      return
    }
    onSave(values)
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={existing ? `Edit ${config.singular}` : config.addLabel}
      descriptionId={descriptionId}
    >
      <form ref={formRef} onSubmit={save} noValidate className="grid gap-6 px-5 py-6 sm:px-6">
        <p id={descriptionId} className="text-ink-muted">
          Your changes stay in this browser. They don’t change the website.
        </p>
        {config.fields.map(field => (
          <EditorField
            key={field.key}
            field={field}
            value={values[field.key]}
            error={problems[field.key]}
            onChange={value => change(field.key, value)}
          />
        ))}
        <div className="flex flex-wrap gap-3 border-t border-border pt-5">
          <Button type="submit">
            <Icon icon={DoneIcon} />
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

function RecordRow({ item, moduleId, highlight, onEdit, onRemove }) {
  const config = modules[moduleId]
  const label = getDisplayLabel(item, moduleId)
  const details = [
    ...config.summary(item),
    item.updatedAt ? `Saved ${formatDate(item.updatedAt)}` : null,
  ].filter(Boolean)
  const hasPhotos = config.fields.some(field => field.type === 'photo')

  // The glow reaches a little past the row on each side, while the lines between rows stay
  // in line with the list.
  return (
    <li>
      <div
        className={`-mx-3 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-sm px-3 py-4 sm:flex-nowrap ${
          highlight ? 'just-changed' : ''
        }`}
      >
        {hasPhotos && <Thumbnail key={item.image} record={item} />}
        <div className="min-w-0 flex-1 basis-48">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 className="break-words text-lg">{label}</h3>
            <Badge tone={item.stage === 'Draft' ? 'preview' : 'neutral'}>
              {stageLabels[item.stage]}
            </Badge>
          </div>
          {details.length > 0 && (
            <p className="mt-1 text-sm text-ink-muted">{details.join(' · ')}</p>
          )}
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="secondary" size="sm" onClick={onEdit} aria-label={`Edit ${label}`}>
            <Icon icon={EditIcon} />
            Edit
          </Button>
          {onRemove && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onRemove}
              aria-label={`Remove ${label}`}
              className="border-danger text-danger hover:bg-danger hover:text-ink-inverse"
            >
              <Icon icon={RemoveIcon} />
              Remove
            </Button>
          )}
        </div>
      </div>
    </li>
  )
}

function ContentManager({ moduleId, items, onSave, onDelete, onMessage, onActivity }) {
  const config = modules[moduleId]
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [editing, setEditing] = useState(undefined)
  // The row saved last glows for a moment, so it is easy to find in the list.
  const [justSaved, setJustSaved] = useState(null)
  const openerRef = useRef(null)
  const listTitleRef = useRef(null)
  const filtered = useMemo(() => {
    const words = search.toLowerCase().trim()
    return items.filter(item => {
      const text = config.fields
        .map(field => item[field.key])
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return text.includes(words) && (filter === 'All' || item.stage === filter)
    })
  }, [items, search, filter, config])

  function openEditor(record) {
    openerRef.current = document.activeElement
    setJustSaved(null)
    setEditing(record)
  }

  function closeEditor() {
    setEditing(undefined)
    const opener = openerRef.current
    requestAnimationFrame(() => {
      if (opener?.isConnected) opener.focus()
      else listTitleRef.current?.focus()
    })
  }

  function saveDraft(values) {
    const id =
      editing?.id || `draft-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
    const record = { ...values, id, stage: 'Draft', updatedAt: new Date().toISOString() }
    onSave(moduleId, record)
    onActivity({
      text: `${editing ? 'Edited' : 'Added'} ${config.noun}`,
      section: moduleId,
      detail: getDisplayLabel(record, moduleId),
    })
    setJustSaved(id)
    closeEditor()
    onMessage('Draft saved in this browser. The website hasn’t changed.')
  }

  function remove(record) {
    const label = getDisplayLabel(record, moduleId)
    if (!window.confirm(`Remove “${label}” from this browser? The website won’t change.`)) return
    onDelete(moduleId, record.id)
    onActivity({ text: `Removed ${config.noun}`, section: moduleId, detail: label })
    onMessage('Removed from this browser. The website hasn’t changed.')
    requestAnimationFrame(() => listTitleRef.current?.focus())
  }

  return (
    <div className="grid gap-10">
      <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-5">
        <div className="max-w-2xl">
          <p className="text-lg">{config.description}</p>
          {config.note && <p className="mt-3 text-ink-muted">{config.note}</p>}
        </div>
        {config.addLabel && (
          <Button onClick={() => openEditor(null)}>
            <Icon icon={AddIcon} />
            {config.addLabel}
          </Button>
        )}
      </div>

      <section aria-labelledby={`${moduleId}-list-title`}>
        <h2 id={`${moduleId}-list-title`} ref={listTitleRef} tabIndex={-1} className="text-3xl">
          {config.listTitle}
        </h2>
        {items.length > 0 && (
          <>
            <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_15rem]">
              <Field>
                <Label htmlFor={`${moduleId}-search`}>Search</Label>
                <Input
                  id={`${moduleId}-search`}
                  type="search"
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                />
              </Field>
              <Field>
                <Label htmlFor={`${moduleId}-filter`}>Show</Label>
                <Select
                  id={`${moduleId}-filter`}
                  value={filter}
                  onChange={event => setFilter(event.target.value)}
                >
                  <option value="All">Everything</option>
                  <option value="Reference">{stageLabels.Reference}</option>
                  <option value="Draft">Drafts</option>
                </Select>
              </Field>
            </div>
            <p className="mt-4 text-sm text-ink-muted" aria-live="polite">
              Showing {filtered.length} of {items.length}
            </p>
          </>
        )}
        {filtered.length > 0 ? (
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {filtered.map(item => (
              <RecordRow
                key={item.id}
                item={item}
                moduleId={moduleId}
                highlight={item.id === justSaved}
                onEdit={() => openEditor(item)}
                onRemove={moduleId === 'foundation' ? undefined : () => remove(item)}
              />
            ))}
          </ul>
        ) : (
          <EmptyState
            className="mt-5"
            title={items.length ? 'Nothing matches' : config.none.title}
            copy={items.length ? 'Try a different word, or show everything.' : config.none.copy}
          />
        )}
      </section>

      {editing !== undefined && (
        <Editor
          key={editing?.id || 'new'}
          moduleId={moduleId}
          existing={editing}
          onClose={closeEditor}
          onSave={saveDraft}
        />
      )}
    </div>
  )
}

function ActivityLog({ entries }) {
  const [show, setShow] = useState('all')
  // Only the sections something has happened in, in the order they first appear.
  const used = [...new Set(entries.map(entry => entry.section ?? 'visits'))]
  const shown =
    show === 'all' ? entries : entries.filter(entry => (entry.section ?? 'visits') === show)

  return (
    <div className="grid gap-10">
      <div className="max-w-2xl">
        <p className="text-lg">
          Everything done in this workspace, newest first: drafts added, changed and removed, the
          voting rules, and each time someone signed in or out.
        </p>
        <p className="mt-3 text-ink-muted">
          It is kept in this browser, so anyone who uses it could change it. When this is live, each
          line also says who did it, and nobody can change or delete a line.
        </p>
      </div>

      <section aria-labelledby="activity-list-title">
        <h2 id="activity-list-title" className="text-3xl">
          What has happened
        </h2>
        {entries.length > 0 ? (
          <>
            <Field className="mt-5 max-w-sm">
              <Label htmlFor="activity-filter">Show</Label>
              <Select
                id="activity-filter"
                value={show}
                onChange={event => setShow(event.target.value)}
              >
                <option value="all">Everything</option>
                {used.map(key => (
                  <option key={key} value={key}>
                    {sectionLabel(key === 'visits' ? undefined : key)}
                  </option>
                ))}
              </Select>
            </Field>
            <p className="mt-4 text-sm text-ink-muted" aria-live="polite">
              Showing {shown.length} of {entries.length}
            </p>
            <ActivityList className="mt-3" entries={shown} />
          </>
        ) : (
          <EmptyState
            className="mt-5"
            title="Nothing yet"
            copy="When you save, remove or lock something, it shows up here."
          />
        )}
      </section>
    </div>
  )
}

function YourData({ content, activity, onDownload, onReset }) {
  const [status, setStatus] = useState('')

  function download() {
    const data = JSON.stringify(
      {
        version: ADMIN_DATA_VERSION,
        description:
          'Drafts and the activity log from the Nqobizitha admin preview. Not published.',
        content,
        activity,
      },
      null,
      2,
    )
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'nqobizitha-admin-local-drafts.json'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    setStatus('Your browser is downloading the file.')
    onDownload()
  }

  return (
    <div className="grid gap-14">
      <section aria-labelledby="data-saved-title" className="max-w-3xl">
        <h2 id="data-saved-title" className="text-3xl">
          Where your work is saved
        </h2>
        <p className="mt-3 text-lg">
          Your drafts and the activity log are saved in this browser, on this computer, and nowhere
          else.
        </p>
        <p className="mt-3 text-ink-muted">
          Anyone who uses this browser can see them, and clearing the browser’s data deletes them.
          Download a copy if you want to keep them.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={download}>
            <Icon icon={DownloadIcon} />
            Download a copy
          </Button>
          <Button variant="secondary" onClick={onReset}>
            <Icon icon={StartAgainIcon} />
            Start again from the website text
          </Button>
        </div>
        <p role="status" className="mt-4 font-bold text-success">
          {status}
        </p>
      </section>

      <section aria-labelledby="data-site-title" className="max-w-3xl">
        <h2 id="data-site-title" className="text-3xl">
          The website
        </h2>
        <FactList
          className="mt-5"
          facts={currentWebsiteHighlights.map(({ label, value }) => [label, value])}
        />
      </section>

      <section aria-labelledby="data-launch-title">
        <h2 id="data-launch-title" className="text-3xl">
          Before this can go live
        </h2>
        <p className="mt-3 max-w-2xl text-ink-muted">
          None of this exists yet. Until it does, this workspace can’t publish anything.
        </p>
        <DetailList className="mt-6" items={beforeLaunch} />
      </section>
    </div>
  )
}

export default function AdminWorkspace() {
  const location = useLocation()
  const { user } = useAuth()
  const section = sectionAt(location.pathname, { live: false })
  // Each staff role sees the sections it may open (src/lib/roles.js). The server checks again.
  const groups = useMemo(() => menuFor(user, { live: false }), [user])
  const allowed = canOpenSection(user, section)
  const { content, setContent, storageWarning } = useLocalWorkspace()
  const activity = useActivityLog()
  const [notice, setNotice] = useState('')

  useEffect(() => setNotice(''), [section])

  function saveRecord(moduleId, record) {
    setContent(previous => ({
      ...previous,
      [moduleId]: previous[moduleId].some(item => item.id === record.id)
        ? previous[moduleId].map(item => (item.id === record.id ? record : item))
        : [record, ...previous[moduleId]],
    }))
  }

  function deleteRecord(moduleId, id) {
    setContent(previous => ({
      ...previous,
      [moduleId]: previous[moduleId].filter(item => item.id !== id),
    }))
  }

  function reset() {
    const sure = window.confirm(
      'Start again from the website text? Your drafts will be deleted from this browser. This can’t be undone, and the website won’t change.',
    )
    if (!sure) return
    setContent(initialContent)
    activity.record({ text: 'Started again from the website text', section: 'settings' })
    setNotice('Back to the website text. Your drafts have been deleted from this browser.')
  }

  let page
  if (!allowed) {
    page = (
      <EmptyState
        title="This section isn’t part of your role"
        copy="Choose a section from the menu. If you need this one, ask our administrator to add it to your account."
      />
    )
  } else if (section === 'overview') {
    page = <Overview groups={groups} content={content} activity={activity.entries} />
  } else if (section === 'elections') page = <AdminElections onActivity={activity.record} />
  else if (section === 'activity') page = <ActivityLog entries={activity.entries} />
  else if (section === 'settings') {
    page = (
      <YourData
        content={content}
        activity={activity.entries}
        onDownload={() =>
          activity.record({ text: 'Downloaded a copy of the drafts', section: 'settings' })
        }
        onReset={reset}
      />
    )
  } else {
    page = (
      <ContentManager
        key={section}
        moduleId={section}
        items={content[section]}
        onSave={saveRecord}
        onDelete={deleteRecord}
        onMessage={setNotice}
        onActivity={activity.record}
      />
    )
  }

  return (
    <AdminShell
      section={section}
      groups={groups}
      notice={notice}
      onNoticeDone={() => setNotice('')}
      banner={
        <>
          <StatusBanner title="Local preview only" className="mb-8">
            Not secure. Data stays in this browser. Please don’t type anyone’s personal details
            here.
          </StatusBanner>
          {storageWarning && (
            <p role="alert" className="mb-8 font-bold text-danger">
              {storageWarning}
            </p>
          )}
        </>
      }
    >
      {page}
    </AdminShell>
  )
}
