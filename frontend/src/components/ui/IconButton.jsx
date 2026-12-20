const tones = {
  light:
    'border border-border-strong bg-surface text-primary-700 hover:border-primary-700 hover:bg-primary-50',
  dark: 'text-ink-inverse hover:bg-primary-900',
}

/**
 * Button that only shows an icon. The label is required because screen readers rely on it.
 * `tone="dark"` is for dark green areas.
 * @param {{label: string, tone?: 'light'|'dark', children: React.ReactNode, className?: string}} props
 */
export default function IconButton({
  label,
  children,
  tone = 'light',
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`grid h-11 w-11 shrink-0 place-items-center rounded-sm transition-colors duration-fast ${tones[tone]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
