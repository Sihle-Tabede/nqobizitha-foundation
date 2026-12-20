import Spinner from './Spinner'

/**
 * The spinner with a few words, while something is being fetched. Screen readers hear the words.
 * It stays hidden for the first moment, so a quick answer doesn't flash it.
 * `fill` centres it in a space a screen tall, so the footer can't jump up and back.
 * @param {{children: React.ReactNode, fill?: boolean, className?: string}} props
 */
export default function Loading({ children, fill = false, className = '' }) {
  const message = (
    <span className="appear-after-pause inline-flex items-center gap-3">
      <Spinner size="lg" className="text-accent-600" />
      <span>{children}</span>
    </span>
  )
  return (
    <div
      role="status"
      className={`${fill ? 'container-shell grid min-h-screen place-items-center py-16' : ''} ${className}`}
    >
      {message}
    </div>
  )
}
