import { forwardRef } from 'react'
import { buttonClass } from '../../lib/button'
import Spinner from './Spinner'

/**
 * Button for actions on the page. Use ButtonLink when it goes somewhere.
 * `busy` is for while its work is being done: it shows the spinner and can't be pressed twice.
 * @param {{busy?: boolean, variant?: 'primary'|'secondary'|'onDark'|'onDarkOutline', size?: 'sm'|'md', fullWidth?: boolean, className?: string, children?: React.ReactNode}} props
 */
const Button = forwardRef(function Button(
  {
    variant,
    size,
    fullWidth,
    className,
    type = 'button',
    busy = false,
    disabled,
    children,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={buttonClass({ variant, size, fullWidth, className })}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...props}
    >
      {busy && <Spinner />}
      {children}
    </button>
  )
})

export default Button
