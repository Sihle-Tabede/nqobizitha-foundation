import Emblem from './Emblem'
import Wordmark from './Wordmark'

/**
 * The mark beside the name: NQOBIZITHA, with the line below in small gold capitals spread to the
 * same width. Everything is drawn in the page, so it needs no download and stays sharp at any
 * size. The name is also there as text, which screen readers and voice control use for the link
 * around it.
 * @param {{onDark?: boolean, subtitle?: string, className?: string}} props
 */
export default function Logo({ onDark = false, subtitle = 'Foundation', className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 min-[390px]:gap-3 ${className}`}>
      <Emblem onDark={onDark} className="h-10 w-auto shrink-0 min-[390px]:h-12 xl:h-[3.25rem]" />
      <span className="block w-[6.75rem] min-[390px]:w-[9.25rem] xl:w-[10.5rem]">
        <span className="sr-only">Nqobizitha {subtitle}</span>
        <Wordmark
          className={`block h-auto w-full ${onDark ? 'text-ink-inverse' : 'text-logo-green'}`}
        />
        <span
          aria-hidden="true"
          className={`mt-1 flex justify-between text-xs font-bold uppercase leading-4 ${
            onDark ? 'text-logo-gold' : 'text-logo-bronze'
          }`}
        >
          {[...subtitle].map((letter, index) => (
            <span key={index}>{letter === ' ' ? '\u00a0' : letter}</span>
          ))}
        </span>
      </span>
    </span>
  )
}
