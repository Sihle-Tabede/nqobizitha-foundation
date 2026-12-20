import { Link } from 'react-router-dom'
import DeveloperCredit from './DeveloperCredit'
import Logo from './Logo'
import { NewTabLink } from './ui'
import { footerGroups } from '../data/navigation'
import { site } from '../data/site'
import { useFoundation } from '../lib/published'

const linkClass =
  'inline-flex min-h-11 items-center gap-1.5 text-ink-inverse-muted underline-offset-4 hover:text-ink-inverse hover:underline'

function FooterLink({ to, href, label }) {
  if (href) {
    return (
      <NewTabLink href={href} className={linkClass}>
        {label}
      </NewTabLink>
    )
  }
  return (
    <Link to={to} className={linkClass}>
      {label}
    </Link>
  )
}

export default function Footer() {
  const { tagline } = useFoundation()
  return (
    <footer className="on-dark bg-primary-950">
      <div className="container-shell grid grid-cols-2 gap-x-6 gap-y-10 py-12 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:py-16">
        <div className="col-span-2 max-w-xs lg:col-span-1">
          <Link to="/" className="inline-block rounded-sm">
            <Logo onDark />
            <span className="sr-only">, home</span>
          </Link>
          <p className="mt-6 text-balance font-display text-2xl font-bold">
            {tagline || 'One bread can feed a community.'}
          </p>
          <p className="mt-2 text-ink-inverse-muted">{site.locationDisplay}</p>
        </div>

        {footerGroups.map(group => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="font-sans text-base tracking-normal">{group.title}</h2>
            <ul className="mt-2">
              {group.links.map(link => (
                <li key={link.label}>
                  <FooterLink {...link} />
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-border-inverse">
        <div className="container-shell flex flex-col gap-x-8 gap-y-4 py-6 text-sm text-ink-inverse-muted md:flex-row md:items-center md:justify-between">
          <div>
            <p>
              © {new Date().getFullYear()} {site.name}
            </p>
            <FooterLink to="/privacy" label="Privacy and staying safe online" />
          </div>
          <DeveloperCredit />
        </div>
      </div>
    </footer>
  )
}
