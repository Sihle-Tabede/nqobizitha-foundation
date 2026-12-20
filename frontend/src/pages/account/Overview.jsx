import { Link } from 'react-router-dom'
import {
  AccountIcon,
  AwardsIcon,
  Badge,
  ButtonLink,
  Card,
  GoIcon,
  Icon,
  LinkList,
  SectionHeading,
  SecurityIcon,
  StatusBanner,
  Loading,
} from '../../components/ui'
import { useAuth } from '../../context/Auth'
import { ADMIN_PREVIEW_ENABLED } from '../../lib/adminPreview'
import { isStaff, staffRoleNames } from '../../lib/roles'
import { thingsToTry } from './takePart'
import { nominationStatus, useMyNominations } from './useMyNominations'

/** One part of the account, summed up, with the way in. */
function Summary({ icon, title, id, to, linkLabel, className = '', children }) {
  return (
    <Card as="section" aria-labelledby={id} className={`grid content-start gap-4 ${className}`}>
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-900">
          <Icon icon={icon} size="lg" />
        </span>
        <h2 id={id} className="text-xl">
          {title}
        </h2>
      </div>
      <div className="grid gap-2 text-ink-muted">{children}</div>
      <Link
        to={to}
        className="inline-link mt-auto inline-flex min-h-11 items-center gap-2 self-end font-bold"
      >
        {linkLabel}
        <Icon icon={GoIcon} />
      </Link>
    </Card>
  )
}

export default function Overview() {
  const { user } = useAuth()
  const nominations = useMyNominations()
  const roles = staffRoleNames(user)
  const latest = nominations.nominations[0]
  const waiting = nominations.nominations.filter(item =>
    ['received', 'in_review'].includes(item.status),
  ).length

  return (
    <div className="grid gap-12">
      {roles.length > 0 && (
        <StatusBanner tone="info" title="You look after the website">
          Your account is a staff account: {roles.join(', ')}.{' '}
          {ADMIN_PREVIEW_ENABLED
            ? 'Go to the admin to keep the website up to date.'
            : 'The admin isn’t part of this website yet.'}
          {ADMIN_PREVIEW_ENABLED && (
            <span className="mt-3 block">
              <ButtonLink to="/admin" size="sm">
                Go to the admin
              </ButtonLink>
            </span>
          )}
        </StatusBanner>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <Summary
          icon={AwardsIcon}
          title="Your nominations"
          id="overview-nominations"
          to="/account/nominations"
          linkLabel="See your nominations"
        >
          {nominations.state === 'loading' && <Loading>Loading…</Loading>}
          {nominations.state === 'failed' && <p>We couldn’t load them just now.</p>}
          {nominations.state === 'ready' && !latest && <p>You haven’t sent a nomination yet.</p>}
          {nominations.state === 'ready' && latest && (
            <>
              <p>
                {nominations.nominations.length === 1
                  ? 'You’ve sent 1 nomination'
                  : `You’ve sent ${nominations.nominations.length} nominations`}
                {waiting ? `, ${waiting} still being looked at.` : '.'}
              </p>
              <p className="flex flex-wrap items-center gap-2 text-ink">
                <span>
                  Latest: <span className="font-bold">{latest.nomineeName}</span>
                </span>
                <Badge tone={nominationStatus[latest.status]?.tone}>
                  {nominationStatus[latest.status]?.label ?? latest.status}
                </Badge>
              </p>
            </>
          )}
        </Summary>

        <Summary
          icon={AccountIcon}
          title="Your details"
          id="overview-details"
          to="/account/details"
          linkLabel="Change your name"
        >
          <p className="break-words font-bold text-ink">{user.name}</p>
          <p className="break-all">{user.email}</p>
        </Summary>

        <Summary
          icon={SecurityIcon}
          title="Sign-in and security"
          id="overview-security"
          className="md:col-span-2"
          to="/account/security"
          linkLabel="Manage how you sign in"
        >
          <p>
            {isStaff(user)
              ? 'You sign in with your password and a code from your authenticator app.'
              : 'You sign in with your email address and password.'}
          </p>
          <p>Change your password, sign out on other devices, or close your account.</p>
        </Summary>
      </div>

      <section aria-labelledby="account-take-part">
        <SectionHeading id="account-take-part" title="Take part" />
        <LinkList items={thingsToTry} className="mt-6" />
      </section>
    </div>
  )
}
