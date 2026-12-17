import CampaignCard from '../components/CampaignCard'
import {
  Accordion,
  ButtonLink,
  CallToAction,
  PageHeader,
  Section,
  SectionHeading,
  ShareBar,
} from '../components/ui'
import { campaigns } from '../data/content'
import { site, socialLinks } from '../data/site'
import { formatCurrency } from '../lib/format'

const [campaign] = campaigns

const questions = [
  {
    title: `Is ${formatCurrency(campaign.goal)} the final goal?`,
    copy: 'Not yet. It is the target we are working with, and we will confirm it here once it has been signed off.',
  },
  {
    title: 'Can I donate on this website?',
    copy: 'Not yet. We first have to confirm how payments will be handled. Until then, please don’t send money to any account or link you can’t check with us.',
  },
  {
    title: 'How will I know how much has been raised?',
    copy: 'We will post amounts here once they have been counted and checked.',
  },
  {
    title: 'Can I join a walk?',
    copy: 'The route, the dates and how to join go up on our Facebook page once they are confirmed.',
  },
]

export default function Campaigns() {
  return (
    <>
      <PageHeader
        title="What we’re raising money for"
        intro="Who it’s for, how far we walk for it, and how you can help."
        breadcrumbs={[{ label: 'Campaigns' }]}
      />

      <Section aria-labelledby="campaign-title">
        <CampaignCard campaign={campaign} titleId="campaign-title" priority>
          <ButtonLink to="/donate">Support this campaign</ButtonLink>
          <ButtonLink href={socialLinks.facebook} variant="secondary">
            Follow it on Facebook
          </ButtonLink>
        </CampaignCard>
        <div className="mt-10 border-t border-border pt-6">
          <ShareBar title={`${campaign.title}, ${site.name}`} />
        </div>
      </Section>

      <Section
        tone="tint"
        aria-labelledby="campaign-questions-title"
        containerClassName="grid gap-6 lg:grid-cols-[1fr_2fr] lg:gap-14"
      >
        <SectionHeading id="campaign-questions-title" title="Questions people ask" />
        <Accordion items={questions} />
      </Section>

      <CallToAction
        id="campaign-next-title"
        title="No money to give? You can still help."
        copy="Share the campaign, lend a hand, or ask your workplace to get behind it."
      >
        <ButtonLink to="/get-involved">See other ways to help</ButtonLink>
      </CallToAction>
    </>
  )
}
