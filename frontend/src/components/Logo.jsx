import Emblem from './Emblem'

/**
 * The flat emblem with the name set as live text beside it, so the name is also what
 * screen readers and voice control use for the link around it. The emblem is drawn in the
 * page, so it needs no download and stays sharp at any size.
 * The full artwork is not used on dark green because its lettering is also dark green.
 * @param {{onDark?: boolean, subtitle?: string, className?: string}} props
 */
export default function Logo({ onDark = false, subtitle = 'Foundation', className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 min-[360px]:gap-2.5 ${className}`}>
      <Emblem className="h-9 w-auto shrink-0 min-[360px]:h-11" />
      <span className="leading-tight">
        <span className="block font-display text-lg font-bold leading-5">Nqobizitha</span>{' '}
        <span
          className={`block text-sm leading-5 ${onDark ? 'text-ink-inverse-muted' : 'text-ink-muted'}`}
        >
          {subtitle}
        </span>
      </span>
    </span>
  )
}
