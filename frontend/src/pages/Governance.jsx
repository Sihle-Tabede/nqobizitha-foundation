import { Badge, ButtonLink, CallToAction, DetailList, PageHeader, Section } from '../components/ui'
import { useFoundation } from '../lib/published'

const note = <Badge tone="warning">To be confirmed</Badge>

const registration = {
  title: 'Registration',
  copy: 'Our NPO, PBO and Section 18A details.',
  note,
}

const items = [
  {
    title: 'The people responsible',
    copy: 'Who sits on the board or serves as a trustee, what they do, and for how long.',
    note,
  },
  {
    title: 'Money and reports',
    copy: 'Annual reports, financial summaries, and how funds are used.',
    note,
  },
  {
    title: 'Policies and complaints',
    copy: 'Privacy, safeguarding, complaints, appeals and whistleblowing.',
    note,
  },
]

export default function Governance() {
  const { npoNumber, pboNumber } = useFoundation()
  const numbers = [npoNumber && `NPO number: ${npoNumber}`, pboNumber && `PBO number: ${pboNumber}`]
    .filter(Boolean)
    .join('. ')
  return (
    <>
      <PageHeader
        title="How we are run"
        intro="You should be able to check who we are and how we use money. We’re still putting this together, so for now each part says what is coming."
        breadcrumbs={[{ label: 'About', to: '/about' }, { label: 'How we are run' }]}
      />
      <Section aria-label="What we will publish">
        <DetailList
          items={[
            numbers ? { title: 'Registration', copy: `${numbers}.` } : registration,
            ...items,
          ]}
        />
      </Section>
      <CallToAction
        id="governance-next-title"
        title="Want to ask about any of this?"
        copy="Send us a message. It’s a fair question."
      >
        <ButtonLink to="/contact">Contact us</ButtonLink>
      </CallToAction>
    </>
  )
}
