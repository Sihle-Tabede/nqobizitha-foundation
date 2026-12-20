// The word NQOBIZITHA in clean geometric capitals: where each letter starts, and its outline.
// Drawing it means the name looks the same on every phone without downloading a font.
const letters = [
  [0, 'M0 200V0h42l76 122V0h42v200h-42L42 78v122z'],
  [
    188,
    'M0 100a100 100 0 1 1 200 0a100 100 0 1 1-200 0zM41 100a59 59 0 1 0 118 0a59 59 0 1 0-118 0zM138 98l70 76-28 26-70-76z',
  ],
  [
    416,
    'M0 100a100 100 0 1 1 200 0a100 100 0 1 1-200 0zM41 100a59 59 0 1 0 118 0a59 59 0 1 0-118 0z',
  ],
  [
    650,
    'M0 0h88c38 0 60 21 60 53c0 20-9 34-24 42c20 7 33 24 33 48c0 36-26 57-66 57H0zM42 37v43h40c15 0 24-8 24-21s-9-22-24-22zM42 115v48h46c17 0 27-9 27-24s-10-24-27-24z',
  ],
  [839, 'M0 0h42v200H0z'],
  [913, 'M4 0h144v34L56 162h94v38H0v-34L92 38H4z'],
  [1095, 'M0 0h42v200H0z'],
  [1163, 'M0 0h156v38H99v162H57V38H0z'],
  [1347, 'M0 0h42v80h76V0h42v200h-42V118H42v82H0z'],
  [1527, 'M73 0h44l73 200h-44l-14-41H58l-14 41H0zM95 50L70 123h50z'],
]

/**
 * Decorative: the same name is in the page as text beside it, for screen readers.
 * Takes the colour of the text around it. Size it with a width class; the height follows.
 * @param {{className?: string}} props
 */
export default function Wordmark({ className = '' }) {
  return (
    <svg
      viewBox="0 0 1717 200"
      width="1717"
      height="200"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {letters.map(([start, outline]) => (
        <path key={start} transform={`translate(${start} 0)`} d={outline} />
      ))}
    </svg>
  )
}
