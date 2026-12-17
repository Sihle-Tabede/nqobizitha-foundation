const sizes = { sm: 16, md: 18, lg: 20 }

/**
 * Shows one of the icons from ./icons. Screen readers skip it, because the words beside it (or the
 * label of its button) already say what it means.
 * Sizes follow the text: `sm` beside small text, `md` beside body text and in buttons, `lg` beside
 * large text, in notices and in buttons that only show an icon.
 * @param {{icon: React.ComponentType<any>, size?: 'sm'|'md'|'lg', className?: string}} props
 */
export default function Icon({ icon: Glyph, size = 'md', className = '' }) {
  return <Glyph size={sizes[size]} aria-hidden="true" className={`shrink-0 ${className}`} />
}
