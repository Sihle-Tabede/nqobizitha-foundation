import { Component } from 'react'
import { buttonClass } from '../lib/button'

// Browsers word a failed download of a page's code differently.
const downloadFailed = error =>
  /dynamically imported module|importing a module script failed|failed to fetch|load failed|unable to preload/i.test(
    String(error?.message || error),
  )

/**
 * What someone sees when a page can't open, whether one page failed or the whole site did.
 * On a weak signal the usual cause is a page that didn't finish downloading, so it says so.
 * The home link is a plain link, because the router may be what broke.
 */
function PageProblem({ error }) {
  const download = downloadFailed(error)
  return (
    <section role="alert" aria-labelledby="page-problem-title" className="max-w-2xl">
      <h1 id="page-problem-title" className="text-4xl">
        {download ? 'This page didn’t finish downloading' : 'This page didn’t open'}
      </h1>
      <p className="section-copy">
        {download
          ? 'The connection may have dropped for a moment. Check your signal or data, then try again.'
          : 'Something went wrong on our side. Trying again usually helps.'}
      </p>
      <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="button" className={buttonClass()} onClick={() => window.location.reload()}>
          Try again
        </button>
        <a href="/" className="text-link">
          Go to the homepage
        </a>
      </div>
    </section>
  )
}

/** The last resort: if the whole site fails, this replaces it. */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) console.error('The site failed to open:', error)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className="container-shell grid min-h-screen content-center py-16">
        <PageProblem error={this.state.error} />
      </main>
    )
  }
}

/**
 * Catches a page that fails to open, while the header and footer keep working.
 * `resetKey` (the address) clears the message when someone moves on.
 */
export class PageErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) console.error('Page failed to open:', error)
  }

  componentDidUpdate(previous) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) {
      this.setState({ error: null })
    }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="container-shell section-space">
        <PageProblem error={this.state.error} />
      </div>
    )
  }
}
