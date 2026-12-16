import { useEffect, useId, useRef } from 'react'
import Icon from './Icon'
import IconButton from './IconButton'
import { CloseIcon } from './icons'

const widths = { normal: 'w-[min(94vw,640px)]', wide: 'w-[min(94vw,960px)]' }

/**
 * Pop-up built on the browser's own <dialog>, so Escape and focus work as expected.
 * It rises into place as it opens (the `dialog` class in index.css) and closes at once.
 * `size="wide"` gives photos more room.
 * @param {{open: boolean, onClose: () => void, title: string, descriptionId?: string, size?: 'normal'|'wide', onKeyDown?: (event: React.KeyboardEvent) => void, children: React.ReactNode}} props
 */
export default function Dialog({
  open,
  onClose,
  title,
  descriptionId,
  size = 'normal',
  onKeyDown,
  children,
}) {
  const ref = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onKeyDown={onKeyDown}
      className={`dialog max-h-[90vh] ${widths[size] || widths.normal} overflow-y-auto rounded-card bg-surface p-0 text-ink shadow-modal backdrop:bg-primary-950/80`}
    >
      <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
        <h2 id={titleId} className="text-xl">
          {title}
        </h2>
        <IconButton label="Close" onClick={onClose}>
          <Icon icon={CloseIcon} size="lg" />
        </IconButton>
      </div>
      {children}
    </dialog>
  )
}
