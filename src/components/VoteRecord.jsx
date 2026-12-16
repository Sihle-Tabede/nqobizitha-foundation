import { voteStatuses } from '../lib/voting'
import { Badge, Card, FactList } from './ui'

/**
 * One payment as the voter sees it: the reference code, whether it counted and why, then the
 * details. Used for the receipt after a practice vote and for the vote checker.
 * @param {{code: string, status: keyof typeof voteStatuses, facts: Array<[string, React.ReactNode]>, children?: React.ReactNode, className?: string}} props
 */
export default function VoteRecord({ code, status, facts, children, className = '' }) {
  const { label, tone, reason } = voteStatuses[status]
  return (
    <Card as="div" className={className}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-ink-muted">Reference code</p>
          <p className="mt-1 break-all font-mono text-2xl font-bold tracking-wider">{code}</p>
        </div>
        <Badge tone={tone}>{label}</Badge>
      </div>
      {reason && <p className="mt-4 max-w-xl">{reason}</p>}
      <FactList className="mt-5" facts={facts} />
      {children}
    </Card>
  )
}
