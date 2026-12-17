import { uiStrings } from '../../content/ui-strings'
import Icon from './Icon'
import IconButton from './IconButton'
import { CloseIcon, InfoIcon, PreviewIcon, SuccessIcon, WarningIcon } from './icons'

const tones = {
  preview: {
    wrap: 'border-preview bg-preview-50 text-ink',
    color: 'text-preview',
    icon: PreviewIcon,
  },
  info: { wrap: 'border-info bg-info-50 text-ink', color: 'text-info', icon: InfoIcon },
  success: {
    wrap: 'border-success bg-success-50 text-ink',
    color: 'text-success',
    icon: SuccessIcon,
  },
  warning: {
    wrap: 'border-warning bg-warning-50 text-ink',
    color: 'text-warning',
    icon: WarningIcon,
  },
}

/**
 * Notice that stays on the page. Say it once per page, in plain words.
 * Pass `onDismiss` for a message someone can close, such as "Draft saved".
 * @param {{tone?: 'preview'|'info'|'success'|'warning', title?: string, onDismiss?: () => void, children?: React.ReactNode, className?: string}} props
 */
export default function StatusBanner({
  tone = 'preview',
  title = tone === 'preview' ? uiStrings.status.previewOnly : undefined,
  onDismiss,
  children,
  className = '',
}) {
  const { wrap, color, icon } = tones[tone]
  return (
    <div
      role="note"
      className={`flex items-start gap-3 rounded-card border p-4 text-base sm:p-5 ${wrap} ${className}`}
    >
      <Icon icon={icon} size="lg" className={`mt-0.5 ${color}`} />
      <div className="max-w-3xl">
        {title && <strong>{title}.</strong>} {children}
      </div>
      {onDismiss && (
        <IconButton label="Dismiss this message" onClick={onDismiss} className="-my-2 ml-auto">
          <Icon icon={CloseIcon} size="lg" />
        </IconButton>
      )}
    </div>
  )
}
