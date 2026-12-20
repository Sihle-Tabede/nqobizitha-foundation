import { useState } from 'react'
import {
  Field,
  HelperText,
  Icon,
  InlineError,
  Input,
  Label,
  NoPhotoIcon,
  Select,
  Textarea,
} from '../components/ui'
import { isSafeMediaUrl } from './adminData'

/** One question in an editor, from its entry in adminData.js. */
export default function EditorField({ field, value, error, onChange }) {
  const id = `admin-field-${field.key}`
  const hintId = field.hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const shared = {
    id,
    invalid: Boolean(error),
    required: field.required || undefined,
    'aria-describedby': [hintId, errorId].filter(Boolean).join(' ') || undefined,
    onChange: event => onChange(event.target.value),
  }

  let control
  if (field.type === 'textarea') {
    control = (
      <Textarea {...shared} value={value || ''} maxLength={field.maxLength || 1400} rows={4} />
    )
  } else if (field.type === 'select') {
    control = (
      <Select {...shared} value={value || field.options[0]}>
        {field.options.map(option => (
          <option key={option}>{option}</option>
        ))}
      </Select>
    )
  } else {
    // Addresses are typed as text, so the form can say what is wrong with them in words.
    const inputs = {
      number: { inputMode: 'numeric', maxLength: 9 },
      year: { type: 'number', inputMode: 'numeric', min: 1900, max: 2100 },
      date: { type: 'date' },
      email: { type: 'email' },
      phone: { type: 'tel' },
      photo: { type: 'text', inputMode: 'url', maxLength: 2048 },
      link: { type: 'text', inputMode: 'url', maxLength: 2048 },
    }
    control = (
      <Input
        {...shared}
        value={value || ''}
        type="text"
        maxLength={field.maxLength || 140}
        autoComplete="off"
        {...inputs[field.type]}
      />
    )
  }

  return (
    <Field>
      <Label htmlFor={id}>{field.label}</Label>
      {field.hint && <HelperText id={hintId}>{field.hint}</HelperText>}
      {control}
      <InlineError id={errorId}>{error}</InlineError>
    </Field>
  )
}

/** The small photo beside an item in a list. */
export function Thumbnail({ record }) {
  const [broken, setBroken] = useState(false)
  if (record.image && isSafeMediaUrl(record.image) && !broken) {
    return (
      <img
        src={record.image}
        alt=""
        loading="lazy"
        onError={() => setBroken(true)}
        className="h-16 w-20 shrink-0 rounded-sm bg-surface-muted object-cover"
      />
    )
  }
  return (
    <span className="grid h-16 w-20 shrink-0 place-items-center rounded-sm bg-surface-muted text-ink-muted">
      <Icon icon={NoPhotoIcon} size="lg" />
    </span>
  )
}
