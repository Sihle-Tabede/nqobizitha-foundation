import Emblem from './Emblem'
import Wordmark from './Wordmark'

/**
 * The flat emblem beside the name, set the way the approved artwork sets it: NQOBIZITHA in its
 * own heavy lettering, with the line below in gold capitals between two thin rules. Everything
 * is drawn in the page, so it needs no download and stays sharp at any size.
 * The name is also there as text, which screen readers and voice control use for the link
 * around it.
 * @param {{onDark?: boolean, subtitle?: string, className?: string}} props
 */
export default function Logo({ onDark = false, subtitle = 'Foundation', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-2 min-[360px]:gap-2.5 min-[390px]:gap-3 ${className}`}
    >
      <Emblem className="h-8 w-auto shrink-0 min-[360px]:h-9 min-[390px]:h-11 xl:h-12" />
      <span className="block w-[6.5rem] min-[360px]:w-[7.5rem] min-[390px]:w-[9.25rem] xl:w-[10.5rem]">
        <Wordmark
          className={`block h-auto w-full ${onDark ? 'text-ink-inverse' : 'text-logo-green'}`}
        />
        <span className="sr-only">Nqobizitha</span>{' '}
        <span
          className={`mt-0.5 flex items-center gap-2 whitespace-nowrap text-xs font-bold uppercase leading-4 tracking-[0.06em] before:h-px before:flex-1 before:bg-logo-gold after:h-px after:flex-1 after:bg-logo-gold min-[390px]:tracking-[0.14em] ${
            onDark ? 'text-logo-gold' : 'text-logo-bronze'
          }`}
        >
          {subtitle}
        </span>
      </span>
    </span>
  )
}
