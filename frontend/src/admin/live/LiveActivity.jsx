import { useState } from 'react'
import { EmptyState, Field, Label, Select } from '../../components/ui'
import { roleLabels } from '../../lib/roles'
import { formatDate } from '../../lib/format'
import { sectionLabel, when } from '../sections'
import { getAuditLog } from './adminApi'
import { useLoaded } from './useLoaded'
import Waiting from './Waiting'

// What each thing in the audit log is, in words. The first part of its name is the group.
const actions = {
  'content.drafted': 'Saved a draft',
  'content.submitted': 'Sent a draft for approval',
  'content.published': 'Published',
  'content.sent_back': 'Sent a draft back',
  'content.withdrawn': 'Took something down',
  'content.restored': 'Put something back',
  'content.draft_deleted': 'Deleted a draft',
  'photo.uploaded': 'Uploaded a photo',
  'nomination.sent': 'Sent a nomination',
  'nomination.withdrawn': 'Withdrew a nomination',
  'nomination.decided': 'Decided on a nomination',
  'nominations.window_set': 'Changed when nominations are open',
  'staff.added': 'Added someone to the staff',
  'staff.roles_changed': 'Changed someone’s roles',
  'staff.two_step_reset': 'Reset someone’s authenticator app',
  'staff.deactivated': 'Switched off an account',
  'staff.activated': 'Switched an account on',
  'staff.link_sent': 'Sent a new password link',
  'account.created': 'Joined',
  'account.email_confirmed': 'Confirmed an email address',
  'account.signed_in': 'Signed in',
  'account.signed_out': 'Signed out',
  'account.signed_out_everywhere': 'Signed out everywhere',
  'account.two_step_set_up': 'Set up an authenticator app',
  'account.recovery_code_used': 'Used a recovery code',
  'account.password_changed': 'Changed a password',
  'account.password_reset': 'Chose a new password from a link',
  'account.name_changed': 'Changed their name',
  'account.closed': 'Closed an account',
}
const groups = {
  content: 'The website',
  photo: 'Photos',
  nominations: 'Nominations',
  staff: 'Staff accounts',
  account: 'Signing in and accounts',
}
const groupOf = entry => {
  const [group] = entry.action.split('.')
  return group === 'nomination' ? 'nominations' : group
}
const rolesIn = roles => roles.map(role => roleLabels[role] ?? role).join(', ')

/** What it was done to, as far as the log says. */
function about({ action, detail }) {
  if (!detail) return ''
  if (action === 'nominations.window_set') {
    return detail.opensAt
      ? `${formatDate(detail.opensAt)} to ${formatDate(detail.closesAt)}`
      : 'Closed'
  }
  return [
    detail.module && sectionLabel(detail.module),
    detail.title ?? detail.name ?? detail.reference,
    Array.isArray(detail.after) && rolesIn(detail.after),
    Array.isArray(detail.roles) && rolesIn(detail.roles),
    detail.reason && `“${detail.reason}”`,
  ]
    .filter(Boolean)
    .join(' · ')
}

function who(entry) {
  if (entry.actorName) return entry.actorName
  if (entry.detail?.by) return 'From the command line'
  return entry.actorId ? 'A closed account' : 'Someone not signed in'
}

/** Who did what, from the server's log, which nobody can change. */
export default function LiveActivity() {
  const { state, data, reload } = useLoaded(getAuditLog)
  const [show, setShow] = useState('all')
  if (state !== 'ready') return <Waiting state={state} onRetry={reload} />
  const { entries } = data
  const shown = show === 'all' ? entries : entries.filter(entry => groupOf(entry) === show)

  return (
    <div className="grid gap-10">
      <p className="max-w-2xl text-lg">
        Who did what, newest first. Nobody can change or delete a line. This shows the latest 500.
      </p>
      <section aria-labelledby="activity-list-title">
        <h2 id="activity-list-title" className="text-3xl">
          What has happened
        </h2>
        <Field className="mt-5 max-w-sm">
          <Label htmlFor="activity-filter">Show</Label>
          <Select id="activity-filter" value={show} onChange={event => setShow(event.target.value)}>
            <option value="all">Everything</option>
            {Object.entries(groups).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <p className="mt-4 text-sm text-ink-muted" aria-live="polite">
          Showing {shown.length} of {entries.length}
        </p>
        {shown.length ? (
          <ol className="mt-3 divide-y divide-border border-y border-border">
            {shown.map(entry => (
              <li key={entry.id} className="py-3">
                <p className="break-words">
                  <span className="font-bold">{actions[entry.action] ?? entry.action}</span>
                  {about(entry) && `: ${about(entry)}`}
                </p>
                <p className="text-sm text-ink-muted">
                  {who(entry)} · {when(entry.at)}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState
            className="mt-5"
            title="Nothing yet"
            copy="Choose Everything to see the rest."
          />
        )}
      </section>
    </div>
  )
}
