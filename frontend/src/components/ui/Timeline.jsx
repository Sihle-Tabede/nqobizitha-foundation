/**
 * Dates and what happens on them, one row each.
 * @param {{items: Array<{label: string, date: string, iso?: string}>, className?: string}} props
 */
export default function Timeline({ items = [], className = '' }) {
  return (
    <ol className={`divide-y divide-border border-y border-border ${className}`}>
      {items.map(item => (
        <li key={item.label} className="flex flex-wrap items-baseline justify-between gap-x-6 py-3">
          <span className="font-bold">{item.label}</span>
          {item.iso ? (
            <time dateTime={item.iso} className="tabular-nums text-ink-muted">
              {item.date}
            </time>
          ) : (
            <span className="text-ink-muted">{item.date}</span>
          )}
        </li>
      ))}
    </ol>
  )
}
