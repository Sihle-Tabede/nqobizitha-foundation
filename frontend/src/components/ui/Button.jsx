import { forwardRef } from 'react'
import { buttonClass } from '../../lib/button'

/**
 * Button for actions on the page. Use ButtonLink when it goes somewhere.
 * @param {{variant?: 'primary'|'secondary'|'onDark'|'onDarkOutline', size?: 'sm'|'md', fullWidth?: boolean, className?: string, children?: React.ReactNode}} props
 */
const Button = forwardRef(function Button(
  { variant, size, fullWidth, className, type = 'button', children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={buttonClass({ variant, size, fullWidth, className })}
      {...props}
    >
      {children}
    </button>
  )
})

export default Button
