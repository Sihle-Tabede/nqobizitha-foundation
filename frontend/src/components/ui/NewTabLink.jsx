import Icon from './Icon'
import { FacebookIcon, InstagramIcon, NewTabIcon, WhatsAppIcon, XIcon } from './icons'

// Links to these sites start with the site's own mark, so people can see where they are going.
const brands = [
  [/(^|\.)facebook\.com$/, FacebookIcon],
  [/(^|\.)instagram\.com$/, InstagramIcon],
  [/^(wa\.me|(.+\.)?whatsapp\.com)$/, WhatsAppIcon],
  [/^(x\.com|twitter\.com)$/, XIcon],
]

/** The mark for a link to Facebook, Instagram, WhatsApp or X, or null for anywhere else. */
export function brandIcon(href) {
  let host
  try {
    host = new URL(href).hostname.replace(/^www\./, '')
  } catch {
    return null
  }
  return brands.find(([site]) => site.test(host))?.[1] ?? null
}

/**
 * A link to another website. It opens in a new tab and tells screen readers so. Stand-alone links
 * end with an arrow and start with the brand's mark when they go to Facebook, Instagram, WhatsApp
 * or X. Links inside a sentence (`inline`) show no icons. Share buttons (`arrow={false}`) keep the
 * mark but leave out the arrow.
 * ButtonLink and TextLink use this when given `href`, so a page rarely needs it directly.
 * @param {{href: string, inline?: boolean, arrow?: boolean, iconSize?: 'sm'|'md'|'lg', className?: string, children?: React.ReactNode}} props
 */
export default function NewTabLink({
  href,
  inline = false,
  arrow = !inline,
  iconSize = 'md',
  className = '',
  children,
  ...props
}) {
  const brand = inline ? null : brandIcon(href)
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} {...props}>
      {brand && <Icon icon={brand} size={iconSize} />}
      {children}
      {arrow && <Icon icon={NewTabIcon} size={iconSize} />}
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  )
}
