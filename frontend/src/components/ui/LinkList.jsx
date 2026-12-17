import { Link } from 'react-router-dom'
import Icon from './Icon'
import { GoIcon } from './icons'

/**
 * Places to go next, one row each. The whole row is the link. Goes under an h2.
 * @param {{items: Array<{title: string, copy?: string, to: string}>, className?: string}} props
 */
export default function LinkList({ items, className = '' }) {
  return (
    <ul className={`divide-y divide-border border-y border-border ${className}`}>
      {items.map(({ title, copy, to }) => (
        <li key={title}>
          <Link
            to={to}
            className={`group grid min-h-16 grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 py-4 ${
              copy ? 'sm:grid-cols-[17rem_1fr_auto]' : ''
            }`}
          >
            <h3 className="font-display text-xl group-hover:text-accent-700 sm:text-2xl">
              {title}
            </h3>
            {copy && (
              <p className="col-span-2 row-start-2 text-ink-muted sm:col-span-1 sm:col-start-2 sm:row-start-1">
                {copy}
              </p>
            )}
            <Icon
              icon={GoIcon}
              size="lg"
              className="text-primary-700 group-hover:text-accent-700"
            />
          </Link>
        </li>
      ))}
    </ul>
  )
}
