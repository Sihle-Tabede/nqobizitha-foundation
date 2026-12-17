import { Link } from 'react-router-dom'
import Logo from './Logo'
import { NewTabLink } from './ui'
import { footerGroups } from '../data/navigation'
import { site } from '../data/site'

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
  return (
    <footer className="on-dark bg-primary-950">
      <div className="container-shell grid grid-cols-2 gap-x-6 gap-y-10 py-12 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:py-16">
        <div className="col-span-2 max-w-xs lg:col-span-1">
          <Link to="/" className="inline-block rounded-sm">
            <Logo onDark />
            <span className="sr-only">, home</span>
          </Link>
          <p className="mt-5 font-display text-xl">One bread can feed a community.</p>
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
        <div className="container-shell flex flex-wrap items-center justify-between gap-x-6 py-3 text-sm text-ink-inverse-muted">
          <p>
            © {new Date().getFullYear()} {site.name}
          </p>
          <FooterLink to="/privacy" label="Privacy and staying safe online" />
        </div>
      </div>
    </footer>
  )
}
