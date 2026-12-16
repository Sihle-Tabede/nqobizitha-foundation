import { Link } from 'react-router-dom'
import Icon from './Icon'
import { NextIcon } from './icons'

/** @param {{items?: Array<{label: string, to?: string}>}} props */
export default function Breadcrumbs({ items = [] }) {
  if (!items.length) return null

  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-x-2 text-sm">
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex items-center gap-2">
            {index > 0 && <Icon icon={NextIcon} size="sm" />}
            {item.to && index < items.length - 1 ? (
              <Link
                to={item.to}
                className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-4 hover:text-accent"
              >
                {item.label}
              </Link>
            ) : (
              <span aria-current={index === items.length - 1 ? 'page' : undefined}>
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
