import { useEffect, useState } from 'react'
import { usePrefersReducedMotion } from '../lib/usePrefersReducedMotion'
import { photoSizes } from '../lib/photoSizes'
import { Icon, IconButton, Image, NextIcon, PauseIcon, PlayIcon, PreviousIcon, Spinner } from './ui'

/** How long each photo stays up. */
export const slideTime = 7000

/**
 * The photos of our events at the top of the homepage, fading from one to the next.
 * - Each photo downloads only when its turn comes, and the one before it stays up until it has
 *   arrived, so there is never an empty frame and nobody pays for photos they don't see.
 * - It can always be paused. It also stops once someone picks a photo themselves, waits while the
 *   controls are in use or the tab is hidden, and never starts by itself when the device asks for
 *   less motion.
 * @param {{photos: Array<object>}} props
 */
export default function HeroSlideshow({ photos }) {
  const reducedMotion = usePrefersReducedMotion()
  // `shown` is on screen. `wanted` is the one asked for, which may still be downloading.
  const [shown, setShown] = useState(0)
  const [wanted, setWanted] = useState(0)
  const [arrived, setArrived] = useState([])
  const [broken, setBroken] = useState([])
  // null until someone presses pause or play, so the device's own setting decides at first.
  const [choice, setChoice] = useState(null)
  const [inUse, setInUse] = useState(false)

  const playing = choice ?? !reducedMotion
  const waiting = wanted !== shown
  const photo = photos[shown]
  const usable = photos.filter((_, index) => !broken.includes(index)).length

  const step = delta => {
    let next = wanted
    do next = (next + delta + photos.length) % photos.length
    while (broken.includes(next) && next !== wanted)
    setWanted(next)
    if (arrived.includes(next)) setShown(next)
  }
  const pick = delta => {
    setChoice(false)
    step(delta)
  }

  // The first photo has to be up before the clock starts.
  const running = playing && !inUse && !waiting && usable > 1 && arrived.includes(shown)
  useEffect(() => {
    if (!running) return undefined
    const timer = window.setInterval(() => {
      if (!document.hidden) step(1)
    }, slideTime)
    return () => window.clearInterval(timer)
    // A new photo on screen starts the clock again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, shown])

  const handleLoad = index => {
    setArrived(list => (list.includes(index) ? list : [...list, index]))
    if (index === wanted) setShown(index)
  }
  const handleError = index => {
    setBroken(list => [...list, index])
    setWanted(shown)
  }

  return (
    <div role="group" aria-roledescription="slideshow" aria-label="Photos from our events">
      <figure>
        <div className="relative aspect-[4/3] overflow-hidden bg-primary-900 sm:rounded-card">
          {photos.map((item, index) => {
            const first = index === 0
            if (!first && index !== wanted && !arrived.includes(index)) return null
            return (
              <div
                key={item.src}
                aria-hidden={index !== shown}
                className={`absolute inset-0 transition-opacity duration-slide ease-in-out ${
                  index === shown ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <Image
                  src={item.src}
                  srcSet={item.srcSet}
                  sizes={photoSizes.hero}
                  alt={item.alt}
                  width={item.width}
                  height={item.height}
                  loading="eager"
                  fetchPriority={first ? 'high' : 'low'}
                  onLoad={() => handleLoad(index)}
                  {...(!first && { onError: () => handleError(index) })}
                  className="h-full w-full object-cover"
                />
              </div>
            )
          })}
        </div>

        {/* Room for two lines, so the words below never jump on a phone. */}
        <figcaption className="flex min-h-14 items-center justify-between gap-4 px-5 pt-3 sm:px-0">
          <p
            aria-live={playing ? 'off' : 'polite'}
            aria-atomic="true"
            className="text-sm leading-snug"
          >
            <span className="font-bold">{photo.title}</span>
            {photo.credit && (
              <span className="block text-xs text-ink-inverse-muted">Photo: {photo.credit}</span>
            )}
          </p>
          {usable > 1 && (
            <div
              className="flex shrink-0"
              onPointerEnter={event => event.pointerType === 'mouse' && setInUse(true)}
              onPointerLeave={() => setInUse(false)}
              onFocus={event => event.target.matches(':focus-visible') && setInUse(true)}
              onBlur={() => setInUse(false)}
            >
              <IconButton tone="dark" label="Previous photo" onClick={() => pick(-1)}>
                <Icon icon={PreviousIcon} size="lg" />
              </IconButton>
              <IconButton
                tone="dark"
                label={playing ? 'Pause the photos' : 'Play the photos'}
                onClick={() => setChoice(!playing)}
              >
                {waiting && !playing ? (
                  <Spinner size="lg" />
                ) : (
                  <Icon icon={playing ? PauseIcon : PlayIcon} size="lg" />
                )}
              </IconButton>
              <IconButton tone="dark" label="Next photo" onClick={() => pick(1)}>
                <Icon icon={NextIcon} size="lg" />
              </IconButton>
            </div>
          )}
          {waiting && !playing && (
            <span className="sr-only" role="status">
              The photo is on its way…
            </span>
          )}
        </figcaption>
      </figure>
    </div>
  )
}
