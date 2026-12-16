import { useEffect, useRef, useState } from 'react'
import { usePreferences } from '../context/Preferences'
import { Icon, IconButton, Image, NextIcon, PreviousIcon } from './ui'

/**
 * Up to three photos at a time that loop around the collection. Works with the
 * arrow buttons, a swipe, or a sideways scroll. It never moves by itself.
 * In low-data mode it says the photos are hidden instead of showing empty boxes.
 * @param {{items: Array<{id: string, image: string, photoAlt: string}>}} props
 */
export default function CircularGallery({ items = [] }) {
  const { lowData } = usePreferences()
  const [start, setStart] = useState(0)
  // Which way the last move went (1 forward, -1 back), so new photos come in from that side.
  const [direction, setDirection] = useState(0)
  const pointerStart = useRef(null)
  const wheelAt = useRef(0)
  const viewportRef = useRef(null)
  const count = items.length
  const visibleCount = Math.min(3, count)

  useEffect(() => {
    setStart(0)
  }, [items])

  const move = delta => {
    if (count <= 1) return
    setDirection(Math.sign(delta))
    setStart(position => (position + (delta % count) + count) % count)
  }

  const handlePointerDown = event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    pointerStart.current = { x: event.clientX, y: event.clientY, id: event.pointerId }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const handlePointerUp = event => {
    const startPoint = pointerStart.current
    if (!startPoint || startPoint.id !== event.pointerId) return
    pointerStart.current = null
    const dx = event.clientX - startPoint.x
    const dy = event.clientY - startPoint.y
    if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1)
  }

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport || count <= 1) return undefined
    const handleWheel = event => {
      // Leave normal up and down scrolling alone.
      if (!event.shiftKey && Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
      if (Math.abs(delta) < 5) return
      event.preventDefault()
      const now = event.timeStamp
      if (now - wheelAt.current < 240) return
      wheelAt.current = now
      setDirection(Math.sign(delta))
      setStart(index => (index + Math.sign(delta) + count) % count)
    }
    viewport.addEventListener('wheel', handleWheel, { passive: false })
    return () => viewport.removeEventListener('wheel', handleWheel)
    // Low-data mode swaps the photos for a sentence, so look for them again when it changes.
  }, [count, lowData])

  if (!count) return null
  if (lowData) {
    return (
      <p className="max-w-2xl text-ink-muted">
        Photos are hidden while low-data mode is on, so they don’t use your data.
      </p>
    )
  }

  const visible = Array.from({ length: visibleCount }, (_, slot) => ({
    item: items[(start + slot) % count],
    index: (start + slot) % count,
  }))
  let slideIn = ''
  if (direction > 0) slideIn = 'slide-in-next'
  else if (direction < 0) slideIn = 'slide-in-previous'

  return (
    <div>
      <div
        ref={viewportRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="Photos of our work"
        className="grid touch-pan-y select-none grid-cols-3 gap-2 sm:gap-4"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          pointerStart.current = null
        }}
      >
        {visible.map(({ item, index }, slot) => (
          <div
            key={`${slot}-${item.id ?? index}`}
            className={`aspect-[3/4] overflow-hidden rounded-card bg-surface-muted sm:aspect-[4/3] ${slideIn}`}
          >
            <Image
              src={item.image}
              alt={item.photoAlt || `Photo ${index + 1}`}
              className="h-full w-full object-cover"
              width="900"
              height="650"
              draggable={false}
            />
          </div>
        ))}
      </div>
      {count > 1 && (
        <div className="mt-5 flex items-center gap-3">
          <IconButton label="Previous photos" onClick={() => move(-1)}>
            <Icon icon={PreviousIcon} size="lg" />
          </IconButton>
          <IconButton label="Next photos" onClick={() => move(1)}>
            <Icon icon={NextIcon} size="lg" />
          </IconButton>
          <p className="tabular-nums text-ink-muted" aria-live="polite" aria-atomic="true">
            Photo {start + 1} of {count}
          </p>
        </div>
      )}
    </div>
  )
}
