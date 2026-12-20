import {
  ButtonLink,
  LinkList,
  PageHeader,
  Section,
  SectionHeading,
  StatusBanner,
} from '../components/ui'
import { site, socialLinks } from '../data/site'
import { useFoundation } from '../lib/published'

const channels = [
  {
    title: 'Facebook',
    copy: 'The best place to reach us. Ask about volunteering, campaigns or partnerships, and see our latest news.',
    href: socialLinks.facebook,
    action: 'Message us on Facebook',
  },
  {
    title: 'Instagram',
    copy: 'Updates and announcements from our work in the community.',
    href: socialLinks.instagram,
    action: 'See our Instagram',
  },
  {
    title: 'Awards page',
    copy: 'For the Umuntu Ubongwa Esaphila Awards: nominees, voting and results.',
    href: socialLinks.awardsFacebook,
    action: 'See the awards page',
  },
]

const shortcuts = [
  { title: 'My family needs help', to: '/request-assistance' },
  { title: 'I want to volunteer', to: '/get-involved#volunteer' },
  { title: 'I want to sponsor or partner', to: '/get-involved#partner' },
  { title: 'I have a question about the awards', to: '/awards' },
]

export default function Contact() {
  const { phone, email } = useFoundation()
  return (
    <>
      <PageHeader
        title="Talk to us"
        intro="Send us a message on Facebook or Instagram. That is where we are easiest to reach right now."
        breadcrumbs={[{ label: 'Contact' }]}
      />

      <Section aria-labelledby="contact-channels-title">
        <SectionHeading id="contact-channels-title" title="Where to find us" />
        <ul className="mt-8 divide-y divide-border border-y border-border">
          {channels.map(({ title, copy, href, action }, index) => (
            <li
              key={title}
              className="grid gap-x-10 gap-y-3 py-6 md:grid-cols-[12rem_1fr_auto] md:items-center"
            >
              <h3 className="font-display text-2xl">{title}</h3>
              <p className="max-w-xl text-ink-muted">{copy}</p>
              <div>
                <ButtonLink href={href} variant={index === 0 ? 'primary' : 'secondary'}>
                  {action}
                </ButtonLink>
              </div>
            </li>
          ))}
        </ul>
        <StatusBanner tone="info" title="Keep private things private" className="mt-8">
          Please don’t put ID numbers, bank details or family matters in a public comment. Send a
          private message instead.
        </StatusBanner>
      </Section>

      <Section
        tone="tint"
        aria-label="Quick links and location"
        containerClassName="grid gap-10 lg:grid-cols-[2fr_1fr] lg:gap-14"
      >
        <div>
          <SectionHeading title="What is it about?" />
          <LinkList items={shortcuts} className="mt-6" />
        </div>
        <div>
          <SectionHeading title="Where we are" />
          <p className="mt-5 text-lg font-bold">{site.locationDisplay}</p>
          {phone && (
            <p className="mt-3">
              Phone:{' '}
              <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="inline-link">
                {phone}
              </a>
            </p>
          )}
          {email && (
            <p className="mt-1 break-words">
              Email:{' '}
              <a href={`mailto:${email}`} className="inline-link">
                {email}
              </a>
            </p>
          )}
          {!phone && !email && (
            <p className="mt-3 text-ink-muted">
              We’ll add a phone number and email address here once they are confirmed.
            </p>
          )}
        </div>
      </Section>
    </>
  )
}
