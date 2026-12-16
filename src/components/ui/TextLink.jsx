import { Link } from 'react-router-dom'
import Icon from './Icon'
import { BackIcon, GoIcon } from './icons'
import NewTabLink from './NewTabLink'

/**
 * Stand-alone text link with an arrow. Pass `to` for our own pages, `href` for other websites,
 * and `back` when the link goes back a step.
 * Use the .inline-link class instead for links inside a sentence.
 * @param {{to?: string, href?: string, back?: boolean, className?: string, children?: React.ReactNode}} props
 */
export default function TextLink({ to, href, back = false, className = '', children, ...props }) {
  if (href) {
    return (
      <NewTabLink href={href} className={`text-link ${className}`} {...props}>
        {children}
      </NewTabLink>
    )
  }
  return (
    <Link to={to} className={`text-link ${className}`} {...props}>
      {back && <Icon icon={BackIcon} />}
      {children}
      {!back && <Icon icon={GoIcon} />}
    </Link>
  )
}
