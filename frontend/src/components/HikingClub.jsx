import { hikingClub as club } from '../data/content'
import { usePreferences } from '../context/Preferences'
import { formatCurrency, formatDate } from '../lib/format'
import { photoSizes } from '../lib/photoSizes'
import { useHike } from '../lib/published'
import { ButtonLink, FactList, NewTabLink, Photo, Section, SectionHeading } from './ui'

const { photo, whatsapp } = club
const joinLink = `https://wa.me/${whatsapp.number}?text=${encodeURIComponent(
  'Hello, I would like to join the hiking club.',
)}`

// The day itself still counts as to come, in South African time.
const stillToCome = (hike, now) => now < new Date(`${hike.date}T23:59:59+02:00`)

/** What the hiking club is, what to bring, and how to join it on WhatsApp. */
export default function HikingClub({ now = new Date() }) {
  const { lowData } = usePreferences()
  const hike = useHike()
  const upcoming = stillToCome(hike, now)
  const day = formatDate(hike.date, { weekday: 'long', month: 'long' })
  return (
    <Section
      id="hiking-club"
      tone="dark"
      aria-labelledby="hiking-club-title"
      containerClassName="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-14"
    >
      <div>
        <SectionHeading id="hiking-club-title" title="Join the hiking club" />
        <p className="mt-4 max-w-xl text-lg text-ink-inverse-muted">
          Morning hikes around Pongola, open to everyone aged {club.minimumAge} and over.
        </p>
        <FactList
          tone="dark"
          className="mt-7"
          facts={[
            ['Next hike', upcoming ? day : 'Coming soon'],
            ...(upcoming ? [] : [['Our last hike', day]]),
            [upcoming ? 'Starts at' : 'Started at', hike.time],
            ['Where', hike.place],
            ['How far', `${club.distance} km, free to join`],
            ['Yearly membership', formatCurrency(club.yearlyFee)],
          ]}
        />
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
          <ButtonLink href={joinLink} variant="onDark">
            Register on WhatsApp
          </ButtonLink>
          <p>
            or save the number: <strong className="whitespace-nowrap">{whatsapp.label}</strong>
          </p>
        </div>
        {!upcoming && (
          <p className="mt-4 text-ink-inverse-muted">
            We’ll announce the date of the next hike here.
          </p>
        )}
      </div>

      <div>
        <Photo photo={photo} sizes={photoSizes.hiking} className="aspect-[3/2]" />
        {!lowData && (
          <p className="mt-2 text-xs text-ink-inverse-muted">
            {photo.place}. Photo:{' '}
            <NewTabLink href={photo.sourceUrl} inline className="inline-link font-normal">
              {photo.author}
            </NewTabLink>
            ,{' '}
            <NewTabLink href={photo.licenceUrl} inline className="inline-link font-normal">
              {photo.licence}
            </NewTabLink>
          </p>
        )}
        <h3 className="mt-6 text-xl">What to bring</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-inverse-muted">
          {club.bring.map(item => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </Section>
  )
}
