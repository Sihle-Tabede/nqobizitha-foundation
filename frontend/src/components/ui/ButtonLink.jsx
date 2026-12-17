import { Link } from 'react-router-dom'
import { buttonClass } from '../../lib/button'
import NewTabLink from './NewTabLink'

/**
 * Link that looks like a button. Pass `to` for our own pages, `href` for other websites.
 * @param {{to?: string, href?: string, variant?: 'primary'|'secondary'|'onDark'|'onDarkOutline', size?: 'sm'|'md', fullWidth?: boolean, className?: string, children?: React.ReactNode}} props
 */
export default function ButtonLink({
  to,
  href,
  variant,
  size,
  fullWidth,
  className,
  children,
  ...props
}) {
  const classes = buttonClass({ variant, size, fullWidth, className })
  if (href) {
    return (
      <NewTabLink href={href} className={classes} {...props}>
        {children}
      </NewTabLink>
    )
  }
  return (
    <Link to={to} className={classes} {...props}>
      {children}
    </Link>
  )
}
