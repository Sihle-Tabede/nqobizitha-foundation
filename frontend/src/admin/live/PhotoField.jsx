import { useState } from 'react'
import {
  Button,
  Checkbox,
  Field,
  Icon,
  InlineError,
  Label,
  RemoveIcon,
  Spinner,
} from '../../components/ui'
import { uploadPhoto, whatWentWrong } from './adminApi'
import { shrinkPhoto } from './shrinkPhoto'

/** Chooses a photo from this device, makes it small and uploads it. `value` is its address. */
export default function PhotoField({ field, value, error, onChange }) {
  const id = `admin-field-${field.key}`
  const [agreed, setAgreed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  async function choose(event) {
    const [file] = event.target.files
    // So choosing the same file again counts as a change.
    event.target.value = ''
    if (!file) return
    setBusy(true)
    setProblem('')
    let data
    try {
      data = await shrinkPhoto(file)
    } catch {
      setProblem('We couldn’t open that file. Try a JPG or PNG photo.')
      setBusy(false)
      return
    }
    try {
      onChange((await uploadPhoto(data)).url)
      setAgreed(false)
    } catch (failure) {
      setProblem(whatWentWrong(failure))
    }
    setBusy(false)
  }

  const shownError = problem || error
  return (
    <Field>
      <Label htmlFor={id}>{field.label}</Label>
      {value && (
        <div className="flex flex-wrap items-end gap-4">
          <img
            src={value}
            alt="The one chosen now"
            className="h-32 w-44 rounded-sm bg-surface-muted object-cover"
          />
          <Button variant="secondary" size="sm" onClick={() => onChange('')}>
            <Icon icon={RemoveIcon} />
            Take the photo out
          </Button>
        </div>
      )}
      <Checkbox
        id={`${id}-agreed`}
        checked={agreed}
        onChange={event => setAgreed(event.target.checked)}
        label="Everyone who can be recognised in the new photo has agreed to it being on the website, and a parent or guardian has agreed for each child."
      />
      <p id={`${id}-hint`} className="text-sm text-ink-muted">
        {agreed
          ? 'Choose a photo from this device. We make it smaller, and leave out where it was taken.'
          : 'Tick the box first, then choose a photo.'}
      </p>
      <input
        id={id}
        type="file"
        accept="image/*"
        disabled={!agreed || busy}
        aria-invalid={Boolean(shownError) || undefined}
        aria-describedby={`${id}-hint${shownError ? ` ${id}-error` : ''}`}
        onChange={choose}
        className="field cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
      />
      <p role="status">
        {busy && (
          <span className="inline-flex items-center gap-2">
            <Spinner /> Uploading the photo…
          </span>
        )}
      </p>
      <InlineError id={`${id}-error`}>{shownError}</InlineError>
    </Field>
  )
}
