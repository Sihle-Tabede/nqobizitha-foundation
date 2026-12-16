/**
 * What to show when a list or search has nothing in it, with a next step if there is one.
 * @param {{title?: string, copy?: string, action?: React.ReactNode, className?: string}} props
 */
export default function EmptyState({
  title = 'Nothing here yet',
  copy = 'Try a different word, or clear the filter.',
  action,
  className = '',
}) {
  return (
    <div className={`rounded-card bg-background p-6 sm:p-8 ${className}`}>
      <h2 className="text-2xl">{title}</h2>
      <p className="mt-2 max-w-2xl text-ink-muted">{copy}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
