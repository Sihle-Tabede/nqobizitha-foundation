import { useId, useState } from 'react'
import { Button, Dialog, Field, InlineError, Label, Textarea } from '../../components/ui'

/**
 * Asks why before doing something people will want to look back on. `onConfirm` gets the reason
 * and may return a promise; the dialog stays open and busy until it settles.
 * @param {{title: string, label: string, action: string, optional?: boolean, onConfirm: (reason: string) => any, onClose: () => void, children?: React.ReactNode}} props
 */
export default function ReasonDialog({
  title,
  label,
  action,
  optional = false,
  onConfirm,
  onClose,
  children,
}) {
  const id = useId()
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (!optional && reason.trim().length < 3) {
      setError('Please say why.')
      document.getElementById(id)?.focus()
      return
    }
    setBusy(true)
    await onConfirm(reason.trim())
    setBusy(false)
  }

  return (
    <Dialog open onClose={onClose} title={title}>
      <form onSubmit={submit} noValidate className="grid gap-6 px-5 py-6 sm:px-6">
        {children}
        <Field>
          <Label htmlFor={id}>{label}</Label>
          <Textarea
            id={id}
            rows={3}
            maxLength={300}
            value={reason}
            invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={event => {
              setReason(event.target.value)
              setError('')
            }}
          />
          <InlineError id={`${id}-error`}>{error}</InlineError>
        </Field>
        <div className="flex flex-wrap gap-3 border-t border-border pt-5">
          <Button type="submit" busy={busy}>
            {action}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
