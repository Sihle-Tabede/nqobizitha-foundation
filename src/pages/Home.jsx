import { Link } from 'react-router-dom'
import CampaignCard from '../components/CampaignCard'
import CircularGallery from '../components/CircularGallery'
import {
  ButtonLink,
  CallToAction,
  Image,
  LinkList,
  NewTabLink,
  Photo,
  Points,
  Section,
  SectionHeading,
  TextLink,
} from '../components/ui'
import { usePreferences } from '../context/Preferences'
import { activities, campaigns, heroPhoto } from '../data/content'
import { socialLinks } from '../data/site'
import { galleryItems, photoAlbums } from '../data/stories'
import { photoSizes, wideHeroPhoto } from '../lib/photoSizes'

const work = [
  {
    title: 'Families in crisis',
    copy: 'When a fire or another emergency hits a household, we bring people together to raise money and offer practical help.',
    to: '/programmes#relief',
  },
  {
    title: 'Young people',
    copy: 'We help young people find mentors, training and skills, and we are asking for a TVET college in uPhongolo.',
    to: '/programmes#youth',
  },
  {
    title: 'Boxing',
    copy: 'The Nqobizitha Boxing Tournament keeps young people active and brings the community together around the ring.',
    to: '/activities',
  },
  {
    title: 'Community awards',
    copy: 'The Umuntu Ubongwa Esaphila Awards thank the people who make a difference here, from artists to taxi drivers.',
    to: '/awards',
  },
]

const waysToHelp = [
  {
    title: 'Give your time',
    copy: 'Help out at an event, mentor a young person, or offer a work skill we could use.',
    link: { to: '/get-involved#volunteer', label: 'Volunteer' },
  },
  {
    title: 'Back a campaign',
    copy: 'See what we are raising money for, who it is for, and how you can support it.',
    link: { to: '/donate', label: 'Support a cause' },
  },
  {
    title: 'Share what you have',
    copy: 'A venue, transport, equipment, training or sponsorship can keep an activity going.',
    link: { to: '/get-involved#partner', label: 'Partner with us' },
  },
]

const awards = activities.find(activity => activity.id === 'recognition-awards')

// The homepage only needs the photos; the stories behind them are on the photos page.
// It takes one photo from each album in turn, so every kind of event shows up early,
// and leaves out photos this page already uses further up.
const usedAbove = new Set(
  [campaigns[0].photo, awards.photo].flatMap(photo => [photo?.src, photo?.tall?.src]),
)
const albumQueues = photoAlbums.map(album =>
  galleryItems.filter(item => item.category === album.category && !usedAbove.has(item.photo)),
)
const galleryPreview = Array.from(
  { length: Math.max(0, ...albumQueues.map(queue => queue.length)) },
  (_, round) => albumQueues.map(queue => queue[round]),
)
  .flat()
  .filter(Boolean)
  .map(({ id, photo, thumb, photoAlt }) => ({ id, image: thumb || photo, photoAlt }))

export default function Home() {
  const { lowData } = usePreferences()
  return (
    <>
      <section className="on-dark relative bg-primary-950" aria-labelledby="home-title">
        {/* In low-data mode the hero is plain green: the photo only sets the scene. */}
        {!lowData && (
          <figure className="relative lg:absolute lg:inset-0">
            <Image
              src={heroPhoto.src}
              srcSet={heroPhoto.srcSet}
              sizes={photoSizes.hero}
              sources={[
                {
                  media: wideHeroPhoto,
                  srcSet: heroPhoto.wideSrcSet,
                  sizes: photoSizes.hero,
                  width: 1920,
                  height: 1058,
                },
              ]}
              alt={heroPhoto.alt}
              width="960"
              height="600"
              loading="eager"
              fetchPriority="high"
              className="aspect-[16/10] w-full object-cover object-[50%_62%] sm:aspect-[2/1] lg:aspect-auto lg:h-full"
            />
            <figcaption className="px-5 pt-3 text-xs text-ink-inverse-muted sm:px-6 lg:absolute lg:bottom-0 lg:right-0 lg:z-10 lg:bg-primary-950 lg:px-3 lg:py-1.5">
              {heroPhoto.place}. Photo:{' '}
              <NewTabLink href={heroPhoto.sourceUrl} inline className="inline-link font-normal">
                {heroPhoto.author}
              </NewTabLink>
              ,{' '}
              <NewTabLink
                href={heroPhoto.licenceUrl}
                inline
                className="inline-link whitespace-nowrap font-normal"
              >
                {heroPhoto.licence}
              </NewTabLink>
            </figcaption>
          </figure>
        )}
        <div className="container-shell relative lg:py-20 xl:py-24">
          <div className="py-10 sm:py-14 lg:max-w-xl lg:bg-primary-950 lg:p-10 xl:p-12">
            <h1 id="home-title" className="text-5xl">
              One Bread Can Feed a Community.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-ink-inverse-muted">
              We are a community foundation in Pongola, KwaZulu-Natal. We help families after a
              crisis, back young people through sport and skills, and thank the people who make a
              difference here.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/get-involved" variant="onDark">
                Get involved
              </ButtonLink>
              <ButtonLink to="/programmes" variant="onDarkOutline">
                See what we do
              </ButtonLink>
            </div>
            <p className="mt-7">
              Does your family need help?{' '}
              <Link to="/request-assistance" className="inline-link">
                Start here
              </Link>
            </p>
          </div>
        </div>
      </section>

      <Section
        aria-labelledby="home-work-title"
        containerClassName="grid gap-8 lg:grid-cols-[1fr_2.6fr] lg:gap-14"
      >
        <div>
          <SectionHeading id="home-work-title" title="What we do" />
          <p className="mt-2">
            <TextLink to="/programmes">See all our work</TextLink>
          </p>
        </div>
        <LinkList items={work} />
      </Section>

      <Section tone="tint" aria-labelledby="home-campaign-title">
        <CampaignCard
          campaign={campaigns[0]}
          titleId="home-campaign-title"
          title="On foot from Pongola to Durban, for two families"
        >
          <ButtonLink to="/campaigns">Read about the walk</ButtonLink>
        </CampaignCard>
      </Section>

      <Section aria-labelledby="home-help-title">
        <SectionHeading id="home-help-title" title="Three ways to help" />
        <Points items={waysToHelp} className="mt-8" />
      </Section>

      <Section
        tone="dark"
        aria-labelledby="home-awards-title"
        containerClassName="grid gap-8 md:grid-cols-2 md:items-center lg:gap-14"
      >
        <div>
          <h2 id="home-awards-title" className="text-4xl">
            Give people their flowers while they are still here.
          </h2>
          <p className="mt-5 max-w-xl text-lg text-ink-inverse-muted">
            That is the idea behind the Umuntu Ubongwa Esaphila Awards. They thank artists,
            teachers, taxi drivers, business people and community builders in and around Pongola.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <ButtonLink to="/awards" variant="onDark">
              See the awards
            </ButtonLink>
            <TextLink to="/reflections">Why we do this</TextLink>
          </div>
        </div>
        <Photo photo={awards.photo} sizes="(min-width: 768px) 50vw, 100vw" />
      </Section>

      {galleryPreview.length > 0 && (
        <Section aria-labelledby="home-photos-title">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
            <SectionHeading id="home-photos-title" title="In pictures" />
            <TextLink to="/gallery">See all photos</TextLink>
          </div>
          <CircularGallery items={galleryPreview} />
        </Section>
      )}

      <CallToAction
        id="home-news-title"
        title="Our news goes up on Facebook"
        copy="Follow the page for dates, campaign news and results, or send us a message there."
      >
        <ButtonLink href={socialLinks.facebook}>Follow us on Facebook</ButtonLink>
        <ButtonLink to="/contact" variant="secondary">
          Other ways to reach us
        </ButtonLink>
      </CallToAction>
    </>
  )
}
