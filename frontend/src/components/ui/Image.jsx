import { useState } from 'react'
import { usePreferences } from '../../context/Preferences'
import Icon from './Icon'
import { NoPhotoIcon } from './icons'
import Spinner from './Spinner'

/**
 * Photo that respects low-data mode. When a photo is hidden or fails to load,
 * its description is shown as text so nobody misses what it was about.
 * `sources` swaps in a different crop on some screens: for example, phones get a small
 * landscape crop and only wide screens download the tall original.
 * `spinner` turns one over the frame until the photo arrives. Use it for a photo someone asked
 * to see, not for every card; the element around it needs `relative`.
 * @param {{spinner?: boolean, src: string, alt?: string, className?: string, loading?: 'lazy'|'eager', width?: number|string, height?: number|string, sources?: Array<{media: string, srcSet: string, sizes?: string, width?: number, height?: number}>}} props
 */
export default function Image({
  src,
  alt = '',
  className = '',
  loading = 'lazy',
  sources,
  spinner = false,
  ...props
}) {
  const { lowData } = usePreferences()
  const [failed, setFailed] = useState(false)
  const [arrived, setArrived] = useState(false)

  if (lowData || failed) {
    return (
      <div
        className={`${className} flex min-h-28 items-center justify-center bg-surface-muted p-5 text-center text-sm text-ink-muted`}
        style={{ aspectRatio: 'auto' }}
      >
        <p className="max-w-xs">
          <Icon icon={NoPhotoIcon} size="lg" className="mx-auto mb-2" />
          {lowData ? 'Photo hidden to save data' : 'This photo did not load'}
          {alt && `: ${alt}`}
        </p>
      </div>
    )
  }

  const image = (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={loading}
      decoding="async"
      onError={() => setFailed(true)}
      {...(spinner && { onLoad: () => setArrived(true) })}
      {...props}
    />
  )
  if (spinner) {
    return (
      <>
        {image}
        {!arrived && (
          <span className="appear-after-pause pointer-events-none absolute inset-0 grid place-items-center text-ink-inverse">
            <Spinner size="lg" />
          </span>
        )}
      </>
    )
  }
  if (!sources?.length) return image

  // display: contents keeps the layout exactly as if the <img> stood on its own.
  return (
    <picture className="contents">
      {sources.map(source => (
        <source
          key={source.media}
          media={source.media}
          srcSet={source.srcSet}
          sizes={source.sizes}
          width={source.width}
          height={source.height}
        />
      ))}
      {image}
    </picture>
  )
}
