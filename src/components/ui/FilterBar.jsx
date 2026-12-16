import Icon from './Icon'
import { SearchIcon } from './icons'

/**
 * Search box with an optional drop-down filter.
 * @param {{query: string, onQueryChange: (value: string) => void, searchLabel?: string, options?: Array<string|{value: string, label: string}>, value?: string, onValueChange?: (value: string) => void, filterLabel?: string, className?: string}} props
 */
export default function FilterBar({
  query,
  onQueryChange,
  options = [],
  value,
  onValueChange,
  searchLabel = 'Search',
  filterLabel = 'Filter',
  className = '',
}) {
  return (
    <div className={`grid gap-4 md:grid-cols-[1fr_280px] ${className}`} role="search">
      <label className="block">
        <span className="label">{searchLabel}</span>
        <span className="relative mt-2 block">
          <Icon
            icon={SearchIcon}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="search"
            value={query}
            onChange={event => onQueryChange(event.target.value)}
            className="field pl-11"
          />
        </span>
      </label>
      {options.length > 0 && (
        <label className="block">
          <span className="label">{filterLabel}</span>
          <select
            className="field mt-2"
            value={value}
            onChange={event => onValueChange(event.target.value)}
          >
            {options.map(option => (
              <option key={option.value ?? option} value={option.value ?? option}>
                {option.label ?? option}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  )
}
