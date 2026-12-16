import Footer from './Footer'
import Navbar from './Navbar'

/**
 * The frame of every public page: the skip link, the header, the page itself and the footer.
 * The page is always at least a screen tall, so the footer starts out of sight and can't jump
 * up into view when a short page (such as sign-in) replaces the "Just a moment…" message.
 * Any room left under a short page has the plain section colour, the one pages end on.
 */
export default function PublicLayout({ children }) {
  return (
    <div className="min-h-screen bg-background text-ink">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" tabIndex="-1" className="min-h-screen bg-surface">
        {children}
      </main>
      <Footer />
    </div>
  )
}
