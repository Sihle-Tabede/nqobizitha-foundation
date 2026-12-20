import { useMemo, useState } from 'react'
import {
  Button,
  ButtonLink,
  CallToAction,
  Dialog,
  EmptyState,
  Icon,
  Image,
  NextIcon,
  PageHeader,
  PreviousIcon,
  Section,
  SectionHeading,
  TextLink,
} from '../components/ui'
import { socialLinks } from '../data/site'
import { photoAlbums, photosAwaitingConsent } from '../data/stories'
import { useGalleryItems } from '../lib/published'

// An album only shows when it has at least one photo that can go up.
const albumsOf = photos =>
  photoAlbums
    .map(album => ({
      ...album,
      photos: photos.filter(item => item.category === album.category),
      waiting: photosAwaitingConsent[album.category] || 0,
    }))
    .filter(album => album.photos.length > 0)

const photoCount = count => `${count} ${count === 1 ? 'photo' : 'photos'}`

export default function Gallery() {
  const galleryItems = useGalleryItems()
  const albums = useMemo(() => albumsOf(galleryItems), [galleryItems])
  // Which photo is open: the album it belongs to and its place in that album.
  const [open, setOpen] = useState(null)
  const album = open ? albums.find(item => item.id === open.album) : null
  const photo = album?.photos[open.index]
  const total = album?.photos.length || 0

  // `direction` lets the next photo come in from the side it was asked for.
  const step = delta =>
    setOpen(current => ({
      ...current,
      index: (current.index + delta + total) % total,
      direction: delta,
    }))
  let slideIn = ''
  if (open?.direction > 0) slideIn = 'slide-in-next'
  else if (open?.direction < 0) slideIn = 'slide-in-previous'

  const handleKeyDown = event => {
    if (total < 2) return
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      step(1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      step(-1)
    }
  }

  return (
    <>
      <PageHeader
        title="Photos"
        intro="Charity walks, boxing and community awards: some of what we have done together."
        breadcrumbs={[{ label: 'Our work', to: '/programmes' }, { label: 'Photos' }]}
      >
        {albums.length > 1 && (
          <nav aria-label="Photo albums" className="flex flex-wrap gap-3">
            {albums.map(item => (
              <ButtonLink key={item.id} to={`#${item.id}`} variant="onDarkOutline">
                {item.label}
                <span className="font-normal">{photoCount(item.photos.length)}</span>
              </ButtonLink>
            ))}
          </nav>
        )}
      </PageHeader>

      {albums.length === 0 ? (
        <Section aria-label="Photo collection">
          <EmptyState
            title="We’re still asking for permission"
            copy="We have plenty of photos to show you, but first we want to check with the people in them. Until then, you can see recent ones on our Facebook page."
            action={<ButtonLink href={socialLinks.facebook}>See photos on Facebook</ButtonLink>}
          />
        </Section>
      ) : (
        albums.map((item, albumIndex) => (
          <Section
            key={item.id}
            id={item.id}
            tone={albumIndex % 2 ? 'tint' : 'plain'}
            aria-labelledby={`${item.id}-title`}
          >
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
              <SectionHeading id={`${item.id}-title`} title={item.title} copy={item.description} />
              <TextLink to={item.link.to}>{item.link.label}</TextLink>
            </div>
            <ul className="mt-8 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {item.photos.map((entry, index) => (
                <li key={entry.id}>
                  {/* The title button stretches over the whole photo, so a click anywhere opens it. */}
                  <figure className="group relative">
                    <div className="overflow-hidden rounded-card bg-surface-muted">
                      <Image
                        src={entry.thumb || entry.photo}
                        alt={entry.photoAlt}
                        width={entry.width}
                        height={entry.height}
                        style={{ objectPosition: entry.position }}
                        {...(albumIndex === 0 &&
                          index === 0 && { loading: 'eager', fetchPriority: 'high' })}
                        className="aspect-[4/3] w-full object-cover transition-transform duration-fast motion-safe:group-hover:scale-[1.03]"
                      />
                    </div>
                    <figcaption className="mt-3">
                      <button
                        type="button"
                        onClick={() => setOpen({ album: item.id, index })}
                        className="min-h-11 text-left text-lg font-bold underline decoration-accent decoration-2 underline-offset-[6px] after:absolute after:-inset-1 after:rounded-card hover:text-accent-700 focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:outline-focus"
                      >
                        {entry.title}
                        <span className="sr-only">, see it larger</span>
                      </button>
                      <span className="mt-1 block text-ink-muted">{entry.description}</span>
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
            {item.waiting > 0 && (
              <p className="mt-8 max-w-2xl text-ink-muted">
                More photos will go up once everyone in them has said yes.
              </p>
            )}
          </Section>
        ))
      )}

      <CallToAction
        id="gallery-next-title"
        title="Have a photo from one of our events?"
        copy="We’d like to see it. Please ask everyone in the picture first, especially if there are children."
      >
        <ButtonLink to="/contact">Share it with us</ButtonLink>
        <ButtonLink to="/activities" variant="secondary">
          See our events
        </ButtonLink>
      </CallToAction>

      <Dialog
        open={Boolean(photo)}
        onClose={() => setOpen(null)}
        title={photo?.title || 'Photo'}
        descriptionId="gallery-dialog-description"
        size="wide"
        onKeyDown={handleKeyDown}
      >
        {photo && (
          <>
            <div className="relative bg-primary-950">
              <Image
                key={photo.id}
                src={photo.photo}
                alt={photo.photoAlt}
                width={photo.width}
                height={photo.height}
                loading="eager"
                spinner
                className={`mx-auto block h-auto max-h-[46vh] w-auto max-w-full sm:max-h-[62vh] ${slideIn}`}
              />
            </div>
            <div className="p-5 sm:p-6">
              <p id="gallery-dialog-description">{photo.description}</p>
              {photo.credit && <p className="mt-2 text-sm text-ink-muted">Photo: {photo.credit}</p>}
              {photo.sourceUrl && (
                <p className="mt-3">
                  <TextLink href={photo.sourceUrl}>See {photo.sourceName}</TextLink>
                </p>
              )}
              {total > 1 && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <p className="text-sm text-ink-muted" aria-live="polite" aria-atomic="true">
                    Photo {open.index + 1} of {total}: {album.label}
                  </p>
                  <div className="flex gap-2">
                    <Button variant="secondary" size="sm" onClick={() => step(-1)}>
                      <Icon icon={PreviousIcon} />
                      Previous
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => step(1)}>
                      Next
                      <Icon icon={NextIcon} />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </Dialog>
    </>
  )
}
