// The word NQOBIZITHA in the heavy lettering of the approved artwork
// (branding/nqobizitha-final-logo.png), redrawn as clean flat outlines, one path per letter.
// Drawing it keeps the foundation's own lettering without downloading a font.
const letters = [
  'M0 0h82l131 162V0h88v284h-99L87 146v138H0z',
  'M330 142a147 147 0 1 1 294 0a147 147 0 1 1-294 0zM414 143a63 74 0 1 0 126 0a63 74 0 1 0-126 0zM504 169l142 151H541L462 210z',
  'M637 142a148 148 0 1 1 296 0a148 148 0 1 1-296 0zM722 143a63 74 0 1 0 126 0a63 74 0 1 0-126 0z',
  'M958 0h140c65 0 98 28 98 72c0 30-12 48-30 60c30 11 46 35 46 68c0 56-44 84-118 84H958zM1041 62v47h48c17 0 24-10 24-24s-9-23-26-23zM1041 169v53h52c22 0 32-11 32-27s-12-26-32-26z',
  'M1231 0h80v284h-80z',
  'M1346 0h210v56L1436 218h122v66h-228v-63L1449 67h-103z',
  'M1580 0h80v284h-80z',
  'M1681 0h212v69h-65v215h-83V69h-64z',
  'M1912 0h82v106h104V0h83v284h-83V183h-104v101h-82z',
  'M2300 0h86l113 284h-94l-13-31h-101l-11 31h-87zM2343 114l-27 70h53z',
]

/**
 * Decorative: the same name is in the page as text beside it, for screen readers.
 * Takes the colour of the text around it. Size it with a width class; the height follows.
 * @param {{className?: string}} props
 */
export default function Wordmark({ className = '' }) {
  return (
    <svg
      viewBox="0 -6 2499 326"
      width="2499"
      height="326"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {letters.map(letter => (
        <path key={letter} d={letter} />
      ))}
    </svg>
  )
}
