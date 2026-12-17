import Container from './Container'

const tones = {
  plain: 'bg-surface',
  tint: 'bg-background',
  sand: 'bg-surface-muted',
  dark: 'on-dark bg-primary-950',
}

/**
 * One band of a page: background, vertical spacing and the standard page width.
 * @param {{tone?: 'plain'|'tint'|'sand'|'dark', className?: string, containerClassName?: string, children?: React.ReactNode}} props
 */
export default function Section({
  tone = 'plain',
  className = '',
  containerClassName = '',
  children,
  ...props
}) {
  return (
    <section className={`section-space ${tones[tone]} ${className}`} {...props}>
      <Container className={containerClassName}>{children}</Container>
    </section>
  )
}
