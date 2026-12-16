import { Link } from 'react-router-dom'
import { ADMIN_PREVIEW_ENABLED } from '../lib/adminPreview'
import { Button, ButtonLink, PageHeader, Section } from './ui'

/**
 * Shared sign-in and sign-up page. Accounts do not exist yet, so both pages
 * offer the same thing: look around as a guest. Pass `onOpenAdmin` (sign-in does) to offer the
 * admin preview as well. Builds without the preview leave its words out altogether.
 * @param {{title: string, user: object|null, onEnter: () => void, onOpenAdmin?: () => void, onSignOut: () => void, storageMessage?: string, otherPage: {question: string, to: string, label: string}}} props
 */
export default function AuthShell({
  title,
  user,
  onEnter,
  onOpenAdmin,
  onSignOut,
  storageMessage,
  otherPage,
}) {
  return (
    <>
      <PageHeader
        title={title}
        intro="Accounts aren’t open yet, but you can still look around as a guest."
        breadcrumbs={[{ label: title }]}
      />
      <Section>
        <div className="max-w-2xl">
          {ADMIN_PREVIEW_ENABLED && user?.role === 'admin' ? (
            <div role="status">
              <h2 className="section-title">You’re in the admin preview</h2>
              <p className="section-copy">
                Carry on looking after the website, or sign out so the next person using this
                browser can’t.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonLink to="/admin">Go to the admin</ButtonLink>
                <Button variant="secondary" onClick={onSignOut}>
                  Sign out
                </Button>
              </div>
            </div>
          ) : user ? (
            <div role="status">
              <h2 className="section-title">You’re already looking around as a guest</h2>
              <p className="section-copy">
                Carry on where you left off, or end your visit and start fresh.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonLink to="/account">Go to your guest page</ButtonLink>
                <Button variant="secondary" onClick={onSignOut}>
                  End guest visit
                </Button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={event => {
                event.preventDefault()
                onEnter()
              }}
              aria-label="Guest visit"
            >
              <h2 className="section-title">Look around as a guest</h2>
              <p className="section-copy">
                You’ll see how nominating and voting will work. We won’t ask for your name, email or
                a password, and nothing you type is sent to us.
              </p>
              <Button type="submit" className="mt-6">
                Continue as a guest
              </Button>
            </form>
          )}
          {ADMIN_PREVIEW_ENABLED && !user && onOpenAdmin && (
            <section aria-labelledby="admin-preview-title" className="mt-12">
              <h2 id="admin-preview-title" className="text-2xl">
                Looking after the website?
              </h2>
              <p className="mt-3 text-ink-muted">
                The admin preview is where events, campaigns, photos, the awards and the rest of the
                website are kept up to date. It isn’t protected yet: anyone using this browser can
                open it, and what you change there stays in this browser and doesn’t reach the
                website.
              </p>
              <Button variant="secondary" className="mt-5" onClick={onOpenAdmin}>
                Open the admin preview
              </Button>
            </section>
          )}
          {storageMessage && (
            <p className="mt-5 font-bold text-warning" role="status">
              {storageMessage}
            </p>
          )}
          <p className="mt-10 border-t border-border pt-5 text-ink-muted">
            {otherPage.question}{' '}
            <Link to={otherPage.to} className="inline-link">
              {otherPage.label}
            </Link>
          </p>
        </div>
      </Section>
    </>
  )
}
