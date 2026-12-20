/**
 * Short facts as label and value pairs.
 * `tone="dark"` is for dark green areas.
 * @param {{tone?: 'light'|'dark', facts: Array<[string, React.ReactNode]>, className?: string}} props
 */
export default function FactList({ facts, tone = 'light', className = '' }) {
  return (
    <dl
      className={`divide-y border-y ${
        tone === 'dark'
          ? 'divide-border-inverse border-border-inverse'
          : 'divide-border border-border'
      } ${className}`}
    >
      {facts.map(([label, value]) => (
        <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-6 py-3">
          <dt className={tone === 'dark' ? 'text-ink-inverse-muted' : 'text-ink-muted'}>{label}</dt>
          <dd className="font-bold">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
