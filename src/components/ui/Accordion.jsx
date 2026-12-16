import Icon from './Icon'
import { ExpandIcon } from './icons'

/** @param {{items: Array<{title: string, copy: React.ReactNode}>, className?: string}} props */
export default function Accordion({ items = [], className = '' }) {
  return (
    <div className={`divide-y divide-border border-y border-border ${className}`}>
      {items.map(item => (
        <details key={item.title} className="disclosure py-2">
          <summary className="text-lg font-bold">
            {item.title}
            <Icon icon={ExpandIcon} size="lg" />
          </summary>
          <div className="max-w-2xl pb-4 pt-1 text-ink-muted">{item.copy}</div>
        </details>
      ))}
    </div>
  )
}
