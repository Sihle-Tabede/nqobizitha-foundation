/**
 * Titles on the left, the explanation on the right, with a line between rows.
 * Give an item an `id` to link straight to it.
 * @param {{items: Array<{id?: string, title: string, copy: React.ReactNode, note?: React.ReactNode}>, className?: string}} props
 */
export default function DetailList({ items, className = '' }) {
  return (
    <dl className={`divide-y divide-border border-y border-border ${className}`}>
      {items.map(({ id, title, copy, note }) => (
        <div key={title} id={id} className="grid gap-2 py-6 lg:grid-cols-[1fr_2fr] lg:gap-14">
          <dt className="text-xl font-bold">{title}</dt>
          <dd className="max-w-prose text-ink-muted">
            {copy}
            {note && <div className="mt-3">{note}</div>}
          </dd>
        </div>
      ))}
    </dl>
  )
}
