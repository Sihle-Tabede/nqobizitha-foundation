import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  AccountIcon,
  AwardsIcon,
  Button,
  Icon,
  LinkList,
  OverviewIcon,
  PageHeader,
  Section,
  SectionHeading,
  SecurityIcon,
  SignOutIcon,
  StatusBanner,
} from '../components/ui'
import { useAuth } from '../context/Auth'
import { thingsToTry } from './account/takePart'
import Details from './account/Details'
import Nominations from './account/Nominations'
import Overview from './account/Overview'
import Security from './account/Security'

/*
 * The account area: an overview and three parts, each at its own address, with a menu to
 * move between them (a column on wide screens, a block of tabs on phones).
 */
const accountParts = [
  {
    path: '/account',
    label: 'Overview',
    icon: OverviewIcon,
    title: 'Your account',
    element: <Overview />,
  },
  {
    path: '/account/nominations',
    label: 'Nominations',
    icon: AwardsIcon,
    title: 'Your nominations',
    intro: 'The nominations you’ve sent us, and where each one is.',
    element: <Nominations />,
  },
  {
    path: '/account/details',
    label: 'Your details',
    icon: AccountIcon,
    title: 'Your details',
    intro: 'Your name and the email address you sign in with.',
    element: <Details />,
  },
  {
    path: '/account/security',
    label: 'Sign-in and security',
    icon: SecurityIcon,
    title: 'Sign-in and security',
    intro: 'Your password, where you’re signed in, and closing your account.',
    element: <Security />,
  },
]

export default function Account() {
  const { accountsOpen } = useAuth()
  if (!accountsOpen) {
    return (
      <Routes>
        <Route index element={<GuestPage />} />
        <Route path="*" element={<Navigate to="/account" replace />} />
      </Routes>
    )
  }
  return <AccountArea />
}

function AccountArea() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const part = accountParts.find(item => item.path === pathname.replace(/\/+$/, '')) ?? null
  if (!part) return <Navigate to="/account" replace />
  const overview = part.path === '/account'

  return (
    <>
      <PageHeader
        title={part.title}
        intro={overview ? `Hello, ${user.name}. Here’s your account at a glance.` : part.intro}
        breadcrumbs={
          overview
            ? [{ label: 'Your account' }]
            : [{ label: 'Your account', to: '/account' }, { label: part.title }]
        }
      />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16">
          <AccountMenu />
          <div className="min-w-0 max-w-3xl">{part.element}</div>
        </div>
      </Section>
    </>
  )
}

function AccountMenu() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  async function leave() {
    await signOut()
    navigate('/sign-in', { replace: true })
  }

  return (
    <div className="lg:sticky lg:top-24 lg:self-start">
      <nav aria-label="Your account">
        <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
          {accountParts.map(item => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                end
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-3 rounded-r-sm border-l-4 px-3 py-2 font-bold transition-colors duration-fast ${
                    isActive
                      ? 'border-primary-700 bg-primary-50 text-primary-900'
                      : 'border-transparent text-ink-muted hover:bg-surface-muted hover:text-ink'
                  }`
                }
              >
                <Icon icon={item.icon} size="lg" />
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-5 border-t border-border pt-5">
        <p className="text-sm text-ink-muted">Signed in as</p>
        <p className="break-words font-bold">{user.name}</p>
        <p className="break-all text-sm text-ink-muted">{user.email}</p>
        <Button variant="secondary" size="sm" className="mt-4" onClick={leave}>
          <Icon icon={SignOutIcon} />
          Sign out
        </Button>
      </div>
    </div>
  )
}

/* Accounts closed: the guest visit. */
function GuestPage() {
  const { signOut } = useAuth()
  const navigate = useNavigate()

  function endVisit() {
    signOut()
    navigate('/sign-in', { replace: true })
  }

  return (
    <>
      <PageHeader
        title="Welcome, have a look around"
        intro="You’re here as a guest. Try things out and see how the awards will work."
        breadcrumbs={[{ label: 'Account' }]}
      />
      <Section aria-labelledby="account-try-title">
        <StatusBanner title="This isn’t a real account" className="mb-12">
          You can’t send us a nomination or a vote from here, and nothing you type is saved.
        </StatusBanner>
        <SectionHeading id="account-try-title" title="Things to try" />
        <LinkList items={thingsToTry} className="mt-6" />
        <Button variant="secondary" className="mt-9" onClick={endVisit}>
          End guest visit
        </Button>
      </Section>
    </>
  )
}
