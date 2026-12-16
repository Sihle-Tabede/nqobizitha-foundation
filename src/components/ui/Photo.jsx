import Image from './Image'
import { usePreferences } from '../../context/Preferences'

/**
 * A photo from the data files: keeps its crop position, its description and the
 * photographer's name together so a page cannot show one without the others.
 * Give `sizes` (how wide the frame is) so phones can pick a smaller copy from
 * `photo.srcSet`. Set `priority` only on a photo that shows on the first screen.
 * @param {{photo: {src: string, alt: string, srcSet?: string, position?: string, credit?: string, width?: number, height?: number}, className?: string, sizes?: string, priority?: boolean, sources?: Array<object>}} props
 */
export default function Photo({ photo, className = 'aspect-[3/2]', priority = false, ...props }) {
  const { lowData } = usePreferences()
  return (
    <figure className="relative overflow-hidden rounded-card">
      <Image
        src={photo.src}
        srcSet={photo.srcSet}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        style={{ objectPosition: photo.position }}
        className={`w-full object-cover ${className}`}
        {...(priority && { loading: 'eager', fetchPriority: 'high' })}
        {...props}
      />
      {photo.credit && !lowData && (
        <figcaption className="absolute bottom-0 right-0 bg-primary-950 px-2.5 py-1 text-xs text-ink-inverse">
          Photo: {photo.credit}
        </figcaption>
      )}
    </figure>
  )
}
