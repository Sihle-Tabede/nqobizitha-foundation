import { LinkList, TextLink } from '../../components/ui'
import { formatDate } from '../../lib/format'
import { comingUp, getDisplayLabel } from '../adminData'
import { pathFor, sectionLabel, sections } from '../sections'
import { itemsOf } from './records'

function Records({ records, children }) {
  if (!records.length) return <p className="mt-3 text-ink-muted">{children}</p>
  return (
    <ul className="mt-4 divide-y divide-border border-y border-border">
      {records.map(record => (
        <li key={`${record.module}-${record.id}`} className="py-3">
          <TextLink to={pathFor(record.module)}>
            {getDisplayLabel(record.draft, record.module)}
          </TextLink>
          <p className="text-sm text-ink-muted">
            {sectionLabel(record.module)} · {formatDate(record.updatedAt)}
            {record.note && ` · Sent back: ${record.note}`}
          </p>
        </li>
      ))}
    </ul>
  )
}

/** What needs doing, what is coming up, and the way into every section. */
export default function LiveOverview({ groups, records, mayEdit }) {
  const drafts = records.filter(record => record.draft)
  const dates = mayEdit
    ? comingUp({
        events: itemsOf('events', records).flatMap(({ id, live }) =>
          live ? [{ ...live, id }] : [],
        ),
      })
    : []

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

      {mayEdit && (
        <div className="grid content-start gap-12">
          <section aria-labelledby="admin-waiting-title">
            <h2 id="admin-waiting-title" className="text-2xl">
              Waiting for approval
            </h2>
            <Records records={drafts.filter(record => record.draftStatus === 'submitted')}>
              Nothing is waiting.
            </Records>
          </section>
          <section aria-labelledby="admin-drafts-title">
            <h2 id="admin-drafts-title" className="text-2xl">
              Drafts
            </h2>
            <Records records={drafts.filter(record => record.draftStatus === 'draft')}>
              No drafts. Choose a section to change something.
            </Records>
          </section>
          <section aria-labelledby="admin-dates-title">
            <h2 id="admin-dates-title" className="text-2xl">
              Coming up
            </h2>
            {dates.length ? (
              <ul className="mt-4 divide-y divide-border border-y border-border">
                {dates.slice(0, 5).map(item => (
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
                Nothing with a date is coming up. Give an event a date and it shows here.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
