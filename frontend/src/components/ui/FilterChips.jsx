/**
 * Row of buttons that narrows a list. Pair it with a live count of what is showing.
 * @param {{label: string, options: Array<{value: string, label: string}>, value: string, onChange: (value: string) => void, className?: string}} props
 */
export default function FilterChips({ label, options, value, onChange, className = '' }) {
  return (
    <div role="group" aria-label={label} className={`flex flex-wrap gap-2 ${className}`}>
      {options.map(option => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={`min-h-11 rounded-sm border px-4 text-sm font-bold transition-colors duration-fast ${
              selected
                ? 'border-primary-700 bg-primary-700 text-ink-inverse'
                : 'border-border-strong bg-surface text-ink hover:border-primary-700 hover:bg-primary-50'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
