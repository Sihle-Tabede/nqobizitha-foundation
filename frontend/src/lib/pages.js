/*
 * Each page's code is downloaded only when someone needs it, so the first visit
 * stays small. `loadPage` starts that download, and asking twice reuses the same
 * download. The app starts it early, as soon as someone points at, touches or
 * focuses a link, so most pages open without a wait.
 */
const loaders = {
  '/about': () => import('../pages/About'),
  '/programmes': () => import('../pages/Programmes'),
  '/campaigns': () => import('../pages/Campaigns'),
  '/activities': () => import('../pages/Activities'),
  '/awards': () => import('../pages/Awards'),
  '/awards/rules': () => import('../pages/VotingRules'),
  '/awards/vote': () => import('../pages/VotingPreview'),
  '/awards/check-vote': () => import('../pages/CheckVote'),
  '/awards/results': () => import('../pages/VotingResults'),
  '/awards/nominate': () => import('../pages/Nominate'),
  '/gallery': () => import('../pages/Gallery'),
  '/reflections': () => import('../pages/Reflections'),
  '/privacy': () => import('../pages/Privacy'),
  '/get-involved': () => import('../pages/GetInvolved'),
  '/sign-in': () => import('../pages/SignIn'),
  '/sign-up': () => import('../pages/SignUp'),
  '/account': () => import('../pages/Account'),
  '/verify-email': () => import('../pages/VerifyEmail'),
  '/forgot-password': () => import('../pages/ForgotPassword'),
  '/reset-password': () => import('../pages/ResetPassword'),
  '/donate': () => import('../pages/Donate'),
  '/request-assistance': () => import('../pages/RequestAssistance'),
  '/contact': () => import('../pages/Contact'),
  '/governance': () => import('../pages/Governance'),
  '*': () => import('../pages/NotFound'),
}

const downloads = new Map()
const arrived = new Set()

/** Starts (or reuses) the download of a page's code. A failed download can be tried again. */
export function loadPage(path) {
  const load = loaders[path]
  if (!load) return Promise.reject(new Error(`No page for ${path}`))
  if (!downloads.has(path)) {
    const download = load().then(
      module => {
        arrived.add(path)
        return module
      },
      error => {
        downloads.delete(path)
        throw error
      },
    )
    downloads.set(path, download)
  }
  return downloads.get(path)
}

/** Loads a page ahead of time. Pages that don't exist and failed downloads are ignored. */
export function preloadPage(path) {
  if (loaders[path] && !arrived.has(path)) loadPage(path).catch(() => {})
}

/** True once a page's code is here, so opening it needs no download. */
export const pageHasArrived = path => !loaders[path] || arrived.has(path)
