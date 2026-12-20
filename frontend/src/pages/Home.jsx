import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import CampaignCard from '../components/CampaignCard'
import CircularGallery from '../components/CircularGallery'
import HeroSlideshow from '../components/HeroSlideshow'
import {
  ButtonLink,
  CallToAction,
  LinkList,
  Photo,
  Points,
  Section,
  SectionHeading,
  TextLink,
} from '../components/ui'
import { usePreferences } from '../context/Preferences'
import { activities, heroPhotos } from '../data/content'
import { socialLinks } from '../data/site'
import { photoAlbums } from '../data/stories'
import { useCampaigns, useFoundation, useGalleryItems } from '../lib/published'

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
  {
    title: 'Hiking club',
    copy: 'Early-morning hikes around Pongola for anyone aged 16 and over. Register on WhatsApp.',
    to: '/activities#hiking-club',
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
function previewOf(galleryItems, campaign) {
  const usedAbove = new Set(
    [campaign?.photo, awards.photo].flatMap(photo => [photo?.src, photo?.tall?.src]),
  )
  const albumQueues = photoAlbums.map(album =>
    galleryItems.filter(item => item.category === album.category && !usedAbove.has(item.photo)),
  )
  return Array.from(
    { length: Math.max(0, ...albumQueues.map(queue => queue.length)) },
    (_, round) => albumQueues.map(queue => queue[round]),
  )
    .flat()
    .filter(Boolean)
    .map(({ id, photo, thumb, photoAlt }) => ({ id, image: thumb || photo, photoAlt }))
}

export default function Home() {
  const { lowData } = usePreferences()
  const { tagline } = useFoundation()
  const [campaign] = useCampaigns()
  const galleryItems = useGalleryItems()
  const galleryPreview = useMemo(() => previewOf(galleryItems, campaign), [galleryItems, campaign])
  return (
    <>
      <section className="on-dark bg-primary-950" aria-labelledby="home-title">
        {/* In low-data mode the words stand alone. */}
        <div
          className={`mx-auto w-full max-w-7xl sm:px-6 lg:px-8 lg:py-16 xl:py-20 ${
            lowData ? '' : 'lg:grid lg:grid-cols-2 lg:items-center lg:gap-12 xl:gap-16'
          }`}
        >
          {!lowData && (
            <div className="sm:pt-6 lg:order-last lg:pt-0">
              <HeroSlideshow photos={heroPhotos} />
            </div>
          )}
          <div className="px-5 pb-12 pt-6 sm:px-0 sm:py-12 lg:py-0">
            <h1 id="home-title" className="text-5xl">
              {tagline || 'One Bread Can Feed a Community.'}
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

      {campaign && (
        <Section tone="tint" aria-labelledby="home-campaign-title">
          <CampaignCard
            campaign={campaign}
            titleId="home-campaign-title"
            title={
              campaign.changed ? undefined : 'On foot from Pongola to Durban, for two families'
            }
          >
            <ButtonLink to="/campaigns">
              {campaign.changed ? 'Read about the campaign' : 'Read about the walk'}
            </ButtonLink>
          </CampaignCard>
        </Section>
      )}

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
