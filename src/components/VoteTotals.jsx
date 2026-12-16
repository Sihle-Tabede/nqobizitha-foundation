import { formatNumber } from '../lib/format'
import { leaders, shareOf } from '../lib/voting'
import { Badge } from './ui'

export function votesLabel(votes) {
  return `${formatNumber(votes)} ${votes === 1 ? 'vote' : 'votes'}`
}

/**
 * Counted votes for each nominee, most first. The numbers are written out, so the flat bars are
 * only a picture of them, and screen readers skip the bars.
 * @param {{totals: Array<{nominee: string, votes: number}>, className?: string}} props
 */
export default function VoteTotals({ totals, className = '' }) {
  const sum = totals.reduce((total, row) => total + row.votes, 0)
  const top = leaders(totals)
  const rows = [...totals].sort((a, b) => b.votes - a.votes)

  return (
    <ol className={`grid gap-6 ${className}`}>
      {rows.map(row => {
        const share = shareOf(row.votes, sum)
        return (
          <li key={row.nominee}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg font-bold">
                {row.nominee}
                {top.includes(row.nominee) && (
                  <Badge tone="success">{top.length > 1 ? 'Joint most votes' : 'Most votes'}</Badge>
                )}
              </span>
              <span className="tabular-nums">
                <strong>{votesLabel(row.votes)}</strong>{' '}
                <span className="text-ink-muted">({share}%)</span>
              </span>
            </div>
            <div className="mt-2 h-3 rounded-sm bg-surface-muted" aria-hidden="true">
              <div className="h-full rounded-sm bg-primary-700" style={{ width: `${share}%` }} />
            </div>
          </li>
        )
      })}
    </ol>
  )
}
