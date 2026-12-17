/** @param {{as?: 'div'|'section'|'article', className?: string, children?: React.ReactNode}} props */
export default function Container({ as: Element = 'div', className = '', children, ...props }) {
  return (
    <Element className={`container-shell ${className}`} {...props}>
      {children}
    </Element>
  )
}
