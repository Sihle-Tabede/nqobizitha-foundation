import { Link } from 'react-router-dom'
import {
  ButtonLink,
  CallToAction,
  PageHeader,
  Points,
  Section,
  SectionHeading,
  StatusBanner,
  Steps,
} from '../components/ui'
import { socialLinks } from '../data/site'

const ways = [
  {
    title: 'Give your time',
    copy: 'Help at an event, do some admin, or mentor a young person.',
    link: { to: '#volunteer', label: 'How to volunteer' },
  },
  {
    title: 'Back a campaign',
    copy: 'See what we are raising money for and who it is for.',
    link: { to: '/donate', label: 'Support a cause' },
  },
  {
    title: 'Sponsor or partner',
    copy: 'Get behind a youth activity, a relief campaign or a community project.',
    link: { to: '#partner', label: 'How to partner' },
  },
  {
    title: 'Come out and take part',
    copy: 'Join us for boxing, a charity walk, the hiking club or another community event.',
    link: { to: '/activities', label: 'See our events' },
  },
  {
    id: 'nominate',
    title: 'Thank someone',
    copy: 'Know someone who does a lot of good and gets little credit for it? The awards are for them.',
    link: { to: '/awards', label: 'See the awards' },
  },
  {
    title: 'Open a door',
    copy: 'Tell us about training, education or mentoring that could help a young person.',
    link: { to: '/contact', label: 'Contact us' },
  },
]

const steps = [
  { title: 'Look around', copy: 'See which events or campaigns interest you.' },
  {
    title: 'Send us a message',
    copy: 'Tell us on Facebook what you would like to help with.',
  },
  {
    title: 'Agree on the plan',
    copy: 'We settle what you will do, where and when before you come.',
  },
]

export default function GetInvolved() {
  return (
    <>
      <PageHeader
        title="There’s more than one way to help"
        intro="You don’t have to give money. Your time, a skill, an introduction or simply turning up all count."
        breadcrumbs={[{ label: 'Get involved' }]}
      />

      <Section aria-label="Ways to help">
        <Points items={ways} as="h2" />
      </Section>

      <Section id="volunteer" tone="tint" aria-labelledby="volunteer-title">
        <SectionHeading
          id="volunteer-title"
          title="Volunteer with us"
          copy="We can use help at events and outreach days, professional or digital skills, youth mentors, and extra hands for sport and community activities."
        />
        <Steps steps={steps} />
        <div className="mt-9 flex flex-wrap gap-3">
          <ButtonLink href={socialLinks.facebook}>Message us on Facebook</ButtonLink>
          <ButtonLink to="/activities" variant="secondary">
            See our events
          </ButtonLink>
        </div>
        <StatusBanner tone="info" title="Keep your details safe" className="mt-9">
          Please don’t put ID numbers, documents or bank details in a public comment. We don’t take
          volunteer applications through this website yet.
        </StatusBanner>
      </Section>

      <Section id="partner" aria-labelledby="partner-title">
        <SectionHeading
          id="partner-title"
          title="Businesses and organisations"
          copy="You can help with funding, equipment, a venue, transport, training or professional services."
        />
        <div className="mt-7 flex flex-wrap gap-3">
          <ButtonLink href={socialLinks.facebook}>Message us on Facebook</ButtonLink>
        </div>
        <p className="mt-5 max-w-2xl text-ink-muted">
          Please don’t send bank or identity documents until you have checked who you are dealing
          with. Our own pages are listed on the{' '}
          <Link to="/contact" className="inline-link">
            contact page
          </Link>
          .
        </p>
      </Section>

      <CallToAction
        id="involved-next-title"
        title="Are you the one who needs help?"
        copy="Asking is nothing to be ashamed of. Here is how to reach us privately."
      >
        <ButtonLink to="/request-assistance">Ask for help</ButtonLink>
      </CallToAction>
    </>
  )
}
