/**
 * Button that only shows an icon. The label is required because screen readers rely on it.
 * @param {{label: string, children: React.ReactNode, className?: string}} props
 */
export default function IconButton({ label, children, className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`grid h-11 w-11 shrink-0 place-items-center rounded-sm border border-border-strong bg-surface text-primary-700 transition-colors duration-fast hover:border-primary-700 hover:bg-primary-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
