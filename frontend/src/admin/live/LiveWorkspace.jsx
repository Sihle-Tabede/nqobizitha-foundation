import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { EmptyState, Loading, StatusBanner } from '../../components/ui'
import { useAuth } from '../../context/Auth'
import { loadPublished } from '../../lib/published'
import {
  canDecideNominations,
  canOpenSection,
  canPublish,
  canSetNominationDates,
} from '../../lib/roles'
import AdminShell from '../AdminShell'
import { menuFor, sectionAt } from '../sections'
import { getContent } from './adminApi'
import LiveOverview from './LiveOverview'
import { isPublished } from './records'
import { useLoaded } from './useLoaded'
import Waiting from './Waiting'

const LiveContent = lazy(() => import('./LiveContent'))
const LiveNominations = lazy(() => import('./LiveNominations'))
const LiveStaff = lazy(() => import('./LiveStaff'))
const LiveActivity = lazy(() => import('./LiveActivity'))
const LiveCategories = lazy(() => import('./LiveCategories'))
const AdminElections = lazy(() => import('../AdminElections'))

const isSame = (one, other) => one.module === other.module && one.id === other.id
// The voting section keeps its own log in this browser.
const nothing = () => {}

/**
 * The admin, for staff who are signed in: everything it does goes through the API, which checks
 * each person's roles again, and what is published shows on the website.
 */
export default function LiveWorkspace() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const section = sectionAt(pathname, { live: true })
  const groups = useMemo(() => menuFor(user, { live: true }), [user])
  const mayEdit = canOpenSection(user, 'events') || canOpenSection(user, 'awards')
  const content = useLoaded(mayEdit ? getContent : null)
  const { setData } = content
  const [notice, setNotice] = useState('')
  useEffect(() => setNotice(''), [section])

  /** Puts a new or changed record in the list. */
  const put = useCallback(
    record =>
      setData(data => ({
        ...data,
        records: data.records.some(one => isSame(one, record))
          ? data.records.map(one => (isSame(one, record) ? record : one))
          : [...data.records, record],
      })),
    [setData],
  )
  const records = content.data?.records ?? []

  let page
  if (!canOpenSection(user, section)) {
    page = (
      <EmptyState
        title="This section isn’t part of your role"
        copy="Choose a section from the menu. If you need this one, ask our administrator to add it to your account."
      />
    )
  } else if ((section === 'overview' || isPublished(section)) && content.state !== 'ready') {
    page = <Waiting state={content.state} onRetry={content.reload} />
  } else if (section === 'overview') {
    page = <LiveOverview groups={groups} records={records} mayEdit={mayEdit} />
  } else if (isPublished(section)) {
    page = (
      <LiveContent
        key={section}
        moduleId={section}
        content={{
          records,
          needsTwoPeople: content.data.needsTwoPeople,
          put,
          reload: content.reload,
        }}
        publisher={canPublish(user)}
        onMessage={setNotice}
        onPublished={loadPublished}
      />
    )
  } else if (section === 'categories') page = <LiveCategories />
  else if (section === 'nominations') {
    page = (
      <LiveNominations
        mayDecide={canDecideNominations(user)}
        maySetDates={canSetNominationDates(user)}
        onMessage={setNotice}
      />
    )
  } else if (section === 'staff') page = <LiveStaff me={user} onMessage={setNotice} />
  else if (section === 'activity') page = <LiveActivity />
  else page = <AdminElections onActivity={nothing} />

  return (
    <AdminShell
      section={section}
      groups={groups}
      notice={notice}
      onNoticeDone={() => setNotice('')}
      banner={
        section === 'elections' && (
          <StatusBanner title="Practice only" className="mb-8">
            Voting isn’t open yet. What you set here stays in this browser and doesn’t change the
            website.
          </StatusBanner>
        )
      }
    >
      <Suspense fallback={<Loading>Opening the section…</Loading>}>{page}</Suspense>
    </AdminShell>
  )
}
