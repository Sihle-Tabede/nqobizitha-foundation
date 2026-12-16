import TextLink from './TextLink'

/**
 * Short points side by side, each with a link if it needs one.
 * If the order matters, use Steps instead.
 * @param {{items: Array<{id?: string, title: string, copy: string, link?: {to?: string, href?: string, label: string}}>, as?: 'h2'|'h3', className?: string}} props
 */
export default function Points({ items, as: Heading = 'h3', className = '' }) {
  return (
    <ul className={`grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 ${className}`}>
      {items.map(({ id, title, copy, link }) => {
        const { label, ...destination } = link ?? {}
        return (
          <li key={title} id={id} className="border-t-2 border-primary-700 pt-4">
            <Heading className="font-sans text-xl tracking-normal">{title}</Heading>
            <p className="mt-2 text-ink-muted">{copy}</p>
            {link && (
              <p className="mt-1">
                <TextLink {...destination}>{label}</TextLink>
              </p>
            )}
          </li>
        )
      })}
    </ul>
  )
}
