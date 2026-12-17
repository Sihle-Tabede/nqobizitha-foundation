/**
 * Bordered surface for one self-contained task or record: a form, a receipt, a practice vote.
 * Every card has the same padding.
 * @param {{as?: 'article'|'div'|'section'|'li'|'form', className?: string, children?: React.ReactNode}} props
 */
export default function Card({ as: Element = 'article', className = '', children, ...props }) {
  return (
    <Element className={`card ${className}`} {...props}>
      {children}
    </Element>
  )
}
