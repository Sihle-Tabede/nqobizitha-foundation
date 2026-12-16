const tones = {
  neutral: 'bg-primary-50 text-primary-900',
  preview: 'bg-preview-50 text-preview',
  success: 'bg-success-50 text-success',
  warning: 'bg-warning-50 text-warning',
  danger: 'bg-danger-50 text-danger',
  info: 'bg-info-50 text-info',
}

/** @param {{tone?: keyof typeof tones, children: React.ReactNode, className?: string}} props */
export default function Badge({ tone = 'neutral', children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-sm px-2.5 py-1 text-xs font-bold ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  )
}
