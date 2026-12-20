import Icon from './Icon'
import { WaitingIcon } from './icons'

/**
 * A turning ring that says something is on its way. It is only a picture: always put words
 * beside it (or use Loading), so the message never depends on seeing it turn. It stands still
 * when the device asks for less motion.
 * @param {{size?: 'sm'|'md'|'lg', className?: string}} props
 */
export default function Spinner({ size = 'md', className = '' }) {
  return <Icon icon={WaitingIcon} size={size} className={`motion-safe:animate-spin ${className}`} />
}
