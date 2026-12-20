import { useEffect, useState } from 'react'
import { usePrefersReducedMotion } from '../lib/usePrefersReducedMotion'
import { photoSizes, wideHeroPhoto } from '../lib/photoSizes'
import {
  Icon,
  IconButton,
  Image,
  NewTabLink,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PreviousIcon,
  Spinner,
} from './ui'

/** How long each photo stays up. */
export const slideTime = 7000

/**
 * The photos of home at the top of the homepage, fading from one to the next.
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
    <div
      role="group"
      aria-roledescription="slideshow"
      aria-label="Photos of home"
      className="lg:absolute lg:inset-0"
    >
      <figure className="lg:h-full">
        <div className="relative aspect-[16/10] overflow-hidden sm:aspect-[2/1] lg:aspect-auto lg:h-full">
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
                  sources={[
                    {
                      media: wideHeroPhoto,
                      srcSet: item.wideSrcSet,
                      sizes: photoSizes.hero,
                      width: 1920,
                      height: 1058,
                    },
                  ]}
                  alt={item.alt}
                  width="960"
                  height="600"
                  loading="eager"
                  fetchPriority={first ? 'high' : 'low'}
                  onLoad={() => handleLoad(index)}
                  {...(!first && { onError: () => handleError(index) })}
                  style={{ objectPosition: item.position }}
                  className="h-full w-full object-cover"
                />
              </div>
            )
          })}
        </div>

        {/* Phones keep room for the longest caption, so the words below never jump. */}
        <figcaption className="flex min-h-[7.75rem] items-start justify-between gap-4 px-5 pt-3 min-[360px]:min-h-[6.25rem] sm:min-h-0 sm:items-center text-xs text-ink-inverse-muted sm:px-6 lg:absolute lg:bottom-0 lg:right-0 lg:z-10 lg:bg-primary-950 lg:py-2 lg:pl-5 lg:pr-3">
          <p aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
            <span className="block text-sm font-bold text-ink-inverse">{photo.place}</span>
            Photo:{' '}
            <NewTabLink href={photo.sourceUrl} inline className="inline-link font-normal">
              {photo.author}
            </NewTabLink>
            ,{' '}
            <NewTabLink
              href={photo.licenceUrl}
              inline
              className="inline-link whitespace-nowrap font-normal"
            >
              {photo.licence}
            </NewTabLink>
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
