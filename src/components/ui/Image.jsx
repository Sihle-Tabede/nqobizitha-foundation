import { useState } from 'react'
import { usePreferences } from '../../context/Preferences'
import Icon from './Icon'
import { NoPhotoIcon } from './icons'

/**
 * Photo that respects low-data mode. When a photo is hidden or fails to load,
 * its description is shown as text so nobody misses what it was about.
 * `sources` swaps in a different crop on some screens: for example, phones get a small
 * landscape crop and only wide screens download the tall original.
 * @param {{src: string, alt?: string, className?: string, loading?: 'lazy'|'eager', width?: number|string, height?: number|string, sources?: Array<{media: string, srcSet: string, sizes?: string, width?: number, height?: number}>}} props
 */
export default function Image({
  src,
  alt = '',
  className = '',
  loading = 'lazy',
  sources,
  ...props
}) {
  const { lowData } = usePreferences()
  const [failed, setFailed] = useState(false)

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
      {...props}
    />
  )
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
