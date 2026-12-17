/**
 * Short facts as label and value pairs.
 * @param {{facts: Array<[string, React.ReactNode]>, className?: string}} props
 */
export default function FactList({ facts, className = '' }) {
  return (
    <dl className={`divide-y divide-border border-y border-border ${className}`}>
      {facts.map(([label, value]) => (
        <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-6 py-3">
          <dt className="text-ink-muted">{label}</dt>
          <dd className="font-bold">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
