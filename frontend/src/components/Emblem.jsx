import { useId } from 'react'

// The foundation's mark: four hands reaching for one loaf, the idea of the first logo
// (branding/nqobizitha-final-logo.png) drawn again as a few flat shapes. The same drawing is in
// public/favicon.svg and branding/modern, so change them together.
const turns = [45, 135, 225, 315]
const arm = 'M0-70V-38'
const fingers = 'M-5.4-40v12M0-40v15.5M5.4-40v13M6-42l6.5 7.5'
const loaf = 'M29 52c0-11 8-17 19-17s19 6 19 17v5a4 4 0 0 1-4 4H33a4 4 0 0 1-4-4z'
const cuts = 'M38.5 41l3.5 7M46.5 39.5l3.5 7M54.5 41l3.5 7'

/**
 * Decorative: the name beside it says who we are, so screen readers skip it.
 * `onDark` adds a gold edge, because the green tile would disappear on dark green.
 * @param {{onDark?: boolean, className?: string}} props
 */
export default function Emblem({ onDark = false, className = '' }) {
  const tile = useId()
  return (
    <svg
      viewBox="0 0 96 96"
      width="96"
      height="96"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <clipPath id={tile}>
        <rect width="96" height="96" rx="22" />
      </clipPath>
      <g clipPath={`url(#${tile})`}>
        <rect width="96" height="96" className="fill-logo-green" />
        <g className="stroke-logo-gold">
          {turns.map(turn => (
            <g key={turn} transform={`translate(48 48) rotate(${turn}) translate(0 -2)`}>
              <path d={arm} strokeWidth="15" />
              <path d={fingers} strokeWidth="4.4" strokeLinecap="round" />
            </g>
          ))}
        </g>
        <path className="fill-surface" d={loaf} />
        <path className="stroke-logo-green" d={cuts} strokeWidth="3" strokeLinecap="round" />
      </g>
      {onDark && (
        <rect
          x="1.5"
          y="1.5"
          width="93"
          height="93"
          rx="20.5"
          strokeWidth="3"
          className="stroke-logo-gold"
        />
      )}
    </svg>
  )
}
