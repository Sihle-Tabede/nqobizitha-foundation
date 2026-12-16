// Full class names are written out so Tailwind keeps them in the build.
const variants = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  onDark: 'btn-on-dark',
  onDarkOutline: 'btn-on-dark-outline',
}

/** Class names shared by Button and ButtonLink, so a button and a link never drift apart. */
export function buttonClass({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
} = {}) {
  return ['btn', variants[variant], size === 'sm' && 'btn-sm', fullWidth && 'w-full', className]
    .filter(Boolean)
    .join(' ')
}
