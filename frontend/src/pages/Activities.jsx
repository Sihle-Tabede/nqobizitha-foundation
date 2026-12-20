import ActivityCard from '../components/ActivityCard'
import HikingClub from '../components/HikingClub'
import {
  ButtonLink,
  CallToAction,
  PageHeader,
  Section,
  SectionHeading,
  TextLink,
  Timeline,
} from '../components/ui'
import { awards2026 } from '../data/content'
import { socialLinks } from '../data/site'
import { useEvents } from '../lib/published'

export default function Activities() {
  const activities = useEvents()
  return (
    <>
      <PageHeader
        title="Boxing, awards, hikes and long walks"
        intro="These are the days when people come out to cheer, to walk, and to say thank you."
        breadcrumbs={[{ label: 'Our work', to: '/programmes' }, { label: 'Events' }]}
      />

      <Section aria-labelledby="activities-list-title">
        <SectionHeading
          id="activities-list-title"
          title="Our events"
          copy="Some happen every year. Others happen because a family or a cause needs them."
        />
        <div className="mt-8 grid gap-x-8 gap-y-12 md:grid-cols-3">
          {activities.map((activity, index) => (
            <ActivityCard key={activity.id} activity={activity} priority={index === 0} />
          ))}
        </div>
      </Section>

      <HikingClub />

      <Section
        tone="tint"
        aria-labelledby="activities-dates-title"
        containerClassName="grid gap-8 lg:grid-cols-2 lg:gap-14"
      >
        <div>
          <SectionHeading
            id="activities-dates-title"
            title="Dates for the 2026 awards"
            copy="Voting and ticket sales don’t happen on this website. For nominees, voting and results, go to the awards page on Facebook."
          />
          <p className="mt-3">
            <TextLink href={socialLinks.awardsFacebook}>Awards page on Facebook</TextLink>
          </p>
        </div>
        <Timeline items={awards2026.milestones} />
      </Section>

      <CallToAction
        id="activities-next-title"
        title="Waiting for the next date?"
        copy="We share dates on Facebook once they are confirmed."
      >
        <ButtonLink href={socialLinks.facebook}>Follow us on Facebook</ButtonLink>
        <ButtonLink to="/gallery" variant="secondary">
          See photos
        </ButtonLink>
      </CallToAction>
    </>
  )
}
