import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import PublicLayout from './components/PublicLayout'
import AdminLayout from './admin/AdminLayout'
import { PageErrorBoundary } from './components/ErrorBoundary'
import { useDemoAuth } from './context/DemoAuth'
import { usePreferences } from './context/Preferences'
import { mainLinks } from './data/navigation'
import { site } from './data/site'
import { loadPage, pageHasArrived, preloadPage } from './lib/pages'
import Home from './pages/Home'

const page = path => lazy(() => loadPage(path))
const Gallery = page('/gallery')
const Reflections = page('/reflections')
const Privacy = page('/privacy')
const About = page('/about')
const Campaigns = page('/campaigns')
const Contact = page('/contact')
const Donate = page('/donate')
const Activities = page('/activities')
const Awards = page('/awards')
const Nominate = page('/awards/nominate')
const GetInvolved = page('/get-involved')
const SignIn = page('/sign-in')
const SignUp = page('/sign-up')
const Account = page('/account')
const VotingRules = page('/awards/rules')
const VotingPreview = page('/awards/vote')
const CheckVote = page('/awards/check-vote')
const VotingResults = page('/awards/results')
const Programmes = page('/programmes')
const RequestAssistance = page('/request-assistance')
const Governance = page('/governance')
const NotFound = page('*')
const Styleguide =
  import.meta.env.VITE_ENABLE_STYLEGUIDE === 'true'
    ? lazy(() => import('./pages/Styleguide'))
    : null
const STYLEGUIDE_ENABLED = import.meta.env.VITE_ENABLE_STYLEGUIDE === 'true'
// Left out of the build altogether unless the admin preview is switched on. The check is
// written out here rather than imported from src/lib/adminPreview.js: only then can the
// build see it is false and drop the workspace's code (an imported constant keeps it).
const AdminWorkspace =
  import.meta.env.VITE_ENABLE_ADMIN_PREVIEW === 'true'
    ? lazy(() => import('./admin/AdminWorkspace'))
    : null

// Browser tab title and search description for each page. Keep the title close to the page's h1.
const pages = {
  '/': {
    title: 'Home',
    description: `${site.name} in ${site.location}. We help families after a crisis, back young people through sport and skills, and run community awards.`,
  },
  '/about': {
    title: 'About us',
    description: 'Who we are, what matters to us, and who started the foundation.',
  },
  '/programmes': {
    title: 'Our work',
    description:
      'Help for families in crisis, skills for young people, education, boxing, and community awards in Pongola.',
  },
  '/campaigns': {
    title: 'Campaigns',
    description:
      'The Journey to the Promise Land: a charity walk from Pongola to Durban to rebuild two family homes.',
  },
  '/activities': {
    title: 'Events',
    description: 'Our boxing tournament, community awards and charity walks, with the 2026 dates.',
  },
  '/gallery': {
    title: 'Photos',
    description: 'Boxing, awards and long walks, in pictures.',
  },
  '/reflections': {
    title: 'Why we do this',
    description: 'What we believe about helping families, young people and saying thank you.',
  },
  '/awards': {
    title: 'Umuntu Ubongwa Esaphila Awards',
    description:
      'The 2026 categories, key dates, and how nominating and voting will work for Pongola’s community awards.',
  },
  '/awards/nominate': {
    title: 'Nominate someone',
    description: 'Try the practice nomination form for the community awards.',
  },
  '/awards/rules': {
    title: 'Voting rules',
    description:
      'What a vote in the community awards costs, when it counts, and how anyone can check the result.',
  },
  '/awards/vote': {
    title: 'Practice vote',
    description:
      'Try a practice vote for the community awards, from choosing a nominee to the receipt. No money moves.',
  },
  '/awards/check-vote': {
    title: 'Check a vote',
    description: 'Type a reference code to see whether a vote in the community awards counted.',
  },
  '/awards/results': {
    title: 'Results',
    description: 'How we publish the count and every vote behind it, shown with a made-up example.',
  },
  '/get-involved': {
    title: 'Get involved',
    description: 'Volunteer, partner with us, support a cause or come to an event in Pongola.',
  },
  '/donate': {
    title: 'Support a cause',
    description: 'You can’t donate online yet. Here is what you can do now and how it will work.',
  },
  '/request-assistance': {
    title: 'Ask for help',
    description: 'How to reach us privately if your family needs help, and who to call in danger.',
  },
  '/contact': {
    title: 'Contact us',
    description: 'Reach us on Facebook or Instagram, or find the right page for your question.',
  },
  '/governance': {
    title: 'How we are run',
    description: 'Registration, the people responsible, money and policies. Details to follow.',
  },
  '/privacy': {
    title: 'Privacy and staying safe online',
    description: 'What this website does with your information and how to stay safe online.',
  },
  '/sign-in': {
    title: 'Sign in',
    description: 'Accounts aren’t open yet. Look around as a guest.',
  },
  '/sign-up': {
    title: 'Join us',
    description: 'Accounts aren’t open yet. Look around as a guest.',
  },
  '/account': { title: 'Guest page', description: 'Try out how the awards will work, as a guest.' },
}
const unknownPage = {
  title: 'Page not found',
  description: 'We can’t find that page. Go to the homepage or see what we do.',
}

function setRouteMetadata(pathname) {
  const { title, description } = pages[pathname] ?? unknownPage
  const fullTitle = pathname === '/' ? site.name : `${title} | ${site.name}`
  document.title = fullTitle

  const setMeta = (selector, attribute, value) => {
    let element = document.head.querySelector(selector)
    if (!element) {
      element = document.createElement('meta')
      const match = selector.match(/\[(name|property)="([^"]+)"\]/)
      if (match) element.setAttribute(match[1], match[2])
      document.head.appendChild(element)
    }
    element.setAttribute('content', value)
  }

  setMeta('meta[name="description"]', 'name', description)
  setMeta('meta[property="og:title"]', 'property', fullTitle)
  setMeta('meta[property="og:description"]', 'property', description)
  setMeta('meta[property="og:type"]', 'property', 'website')
  setMeta('meta[name="twitter:title"]', 'name', fullTitle)
  setMeta('meta[name="twitter:description"]', 'name', description)
  setMeta('meta[name="twitter:card"]', 'name', 'summary')
}

/**
 * Asks search engines to leave the page out. Used for the admin preview and the styleguide
 * (robots.txt disallows /admin as well). It sits outside the public layout, which the admin
 * doesn't use.
 */
function useNoIndex(noIndex) {
  useEffect(() => {
    if (!noIndex) return undefined
    const robots = document.createElement('meta')
    robots.setAttribute('name', 'robots')
    robots.setAttribute('content', 'noindex, nofollow')
    document.head.appendChild(robots)
    return () => robots.remove()
  }, [noIndex])
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Scrolls to a #link target and moves focus there. Pages load on demand, so the
 * target may not exist yet: keep looking for up to three seconds.
 */
function goToAnchor(id) {
  const giveUpAt = Date.now() + 3000
  let frame
  const look = () => {
    const target = document.getElementById(id)
    if (target) {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
      target.focus({ preventScroll: true })
      target.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start',
      })
    } else if (Date.now() < giveUpAt) {
      frame = requestAnimationFrame(look)
    }
  }
  frame = requestAnimationFrame(look)
  return () => cancelAnimationFrame(frame)
}

function RouteScroll() {
  // `key` changes on every click, so choosing the same #link twice still scrolls to it.
  const { pathname, hash, key } = useLocation()
  const route = `${pathname}${hash}`
  const previousRoute = useRef(route)

  useEffect(() => {
    const routeChanged = previousRoute.current !== route
    previousRoute.current = route
    setRouteMetadata(pathname)
    if (hash) return goToAnchor(hash.slice(1))
    if (routeChanged) {
      window.scrollTo(0, 0)
      document.getElementById('main-content')?.focus({ preventScroll: true })
    }
    return undefined
  }, [pathname, hash, route, key])

  return null
}

/**
 * Lets each new page rise into place after someone moves to it, so the change of page is
 * easy to follow. The first page someone opens shows at once: animating it would only make
 * them wait. A #link or a new ?search on the same page doesn't count as a new page.
 */
function PageTransition({ children }) {
  const { pathname } = useLocation()
  const [firstPath] = useState(pathname)
  const [moved, setMoved] = useState(false)
  if (!moved && pathname !== firstPath) setMoved(true)
  return (
    <div key={pathname} className={moved ? 'page-enter' : undefined}>
      {children}
    </div>
  )
}

// The site's own page behind a link, or null for other sites, downloads and new tabs.
function linkedPath(target) {
  const link = target instanceof Element ? target.closest('a[href]') : null
  if (!link || link.target === '_blank' || link.hasAttribute('download')) return null
  const url = new URL(link.href, window.location.href)
  return url.origin === window.location.origin ? url.pathname : null
}

/**
 * Keeps moving between pages quick. A page's code starts downloading as soon as
 * someone points at, touches or focuses a link to it. A few seconds after the
 * first page has loaded (so its own photos come first), the pages in the header
 * download quietly too, unless low-data mode is on. If a click still has to wait,
 * a thin bar across the top shows it was heard.
 */
function PageLoading() {
  const { pathname } = useLocation()
  const { lowData } = usePreferences()
  // True from a click on a page that isn't here yet until the next change of page,
  // including a change to a different page than the one clicked.
  const [waiting, setWaiting] = useState(false)
  const [shownPath, setShownPath] = useState(pathname)
  if (shownPath !== pathname) {
    setShownPath(pathname)
    setWaiting(false)
  }

  useEffect(() => {
    const preloadLinked = event => {
      const path = linkedPath(event.target)
      if (path) preloadPage(path)
    }
    const noticeClick = event => {
      // Only clicks the router handled: it cancels the browser's own page load.
      if (!event.defaultPrevented) return
      const path = linkedPath(event.target)
      if (path && path !== pathname && !pageHasArrived(path)) setWaiting(true)
    }
    document.addEventListener('pointerover', preloadLinked, { passive: true })
    document.addEventListener('focusin', preloadLinked)
    document.addEventListener('click', noticeClick)
    return () => {
      document.removeEventListener('pointerover', preloadLinked)
      document.removeEventListener('focusin', preloadLinked)
      document.removeEventListener('click', noticeClick)
    }
  }, [pathname])

  useEffect(() => {
    if (lowData) return undefined
    let idle
    let timer
    const preloadHeaderPages = () => mainLinks.forEach(link => preloadPage(link.to))
    const later = () => {
      timer = window.setTimeout(() => {
        if (window.requestIdleCallback) {
          idle = window.requestIdleCallback(preloadHeaderPages, { timeout: 5000 })
        } else preloadHeaderPages()
      }, 3000)
    }
    if (document.readyState === 'complete') later()
    else window.addEventListener('load', later, { once: true })
    return () => {
      window.removeEventListener('load', later)
      window.clearTimeout(timer)
      if (idle !== undefined) window.cancelIdleCallback(idle)
    }
  }, [lowData])

  return waiting ? <div className="page-loading-bar" aria-hidden="true" /> : null
}

export default function App() {
  const { pathname, search } = useLocation()
  const { user } = useDemoAuth()
  const inAdmin = pathname === '/admin' || pathname.startsWith('/admin/')
  useNoIndex(inAdmin || pathname === '/styleguide')
  // Visual-only route gating: not a security boundary. Server authorization is required for launch.
  if (inAdmin) {
    if (!AdminWorkspace) return <Navigate to="/" replace />
    return user?.role === 'admin' ? (
      <AdminLayout>
        <Suspense
          fallback={
            <div
              className="container-shell grid min-h-[55vh] place-items-center py-16"
              role="status"
            >
              Opening the workspace…
            </div>
          }
        >
          <AdminWorkspace />
        </Suspense>
      </AdminLayout>
    ) : (
      <Navigate to="/sign-in" replace state={{ from: pathname + search }} />
    )
  }

  return (
    <PublicLayout>
      <RouteScroll />
      <PageLoading />
      {/* While a page's code downloads. It fills the screen so the footer can't jump
          up and back, and its words wait a moment so quick loads don't flash them. */}
      <PageErrorBoundary resetKey={pathname}>
        <Suspense
          fallback={
            <div
              className="container-shell grid min-h-screen place-items-center py-16"
              role="status"
            >
              <p className="appear-after-pause">Just a moment…</p>
            </div>
          }
        >
          <PageTransition>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/programmes" element={<Programmes />} />
              <Route path="/campaigns" element={<Campaigns />} />
              <Route path="/activities" element={<Activities />} />
              <Route path="/awards" element={<Awards />} />
              <Route path="/awards/rules" element={<VotingRules />} />
              {/* Anyone can vote now, so the old voter check forwards to the rules. */}
              <Route path="/awards/eligibility" element={<Navigate to="/awards/rules" replace />} />
              <Route path="/awards/vote" element={<VotingPreview />} />
              <Route path="/awards/check-vote" element={<CheckVote />} />
              <Route path="/awards/results" element={<VotingResults />} />
              <Route
                path="/awards/nominate"
                element={
                  user ? (
                    <Nominate />
                  ) : (
                    <Navigate to="/sign-in" replace state={{ from: pathname + search }} />
                  )
                }
              />
              <Route path="/gallery" element={<Gallery />} />
              <Route path="/reflections" element={<Reflections />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/events" element={<Navigate to="/activities" replace />} />
              <Route path="/get-involved" element={<GetInvolved />} />
              <Route path="/sign-in" element={<SignIn />} />
              <Route path="/sign-up" element={<SignUp />} />
              <Route
                path="/account"
                element={
                  user ? (
                    user.role === 'admin' ? (
                      <Navigate to="/admin" replace />
                    ) : (
                      <Account />
                    )
                  ) : (
                    <Navigate to="/sign-in" replace state={{ from: '/account' }} />
                  )
                }
              />
              <Route path="/donate" element={<Donate />} />
              <Route path="/request-assistance" element={<RequestAssistance />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/governance" element={<Governance />} />
              {STYLEGUIDE_ENABLED && Styleguide && (
                <Route path="/styleguide" element={<Styleguide />} />
              )}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </PageTransition>
        </Suspense>
      </PageErrorBoundary>
    </PublicLayout>
  )
}
