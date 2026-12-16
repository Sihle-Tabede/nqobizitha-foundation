import { ButtonLink, CallToAction, DetailList, PageHeader, Section } from '../components/ui'

const guidance = [
  {
    title: 'We don’t collect your details here',
    copy: 'You can’t send us a form, a donation or a vote through this website yet. Anything you type into a practice form stays on your screen and is gone when you leave the page.',
  },
  {
    title: 'What your browser remembers',
    copy: 'If you switch on low-data mode, your browser remembers it for next time. If you look around as a guest, it remembers that for up to two hours. Neither is sent to us.',
  },
  {
    title: 'Keep private things private',
    copy: 'Please don’t post ID numbers, home addresses, bank details, photos of children or family matters in public comments.',
  },
  {
    title: 'Check before you pay or vote',
    copy: 'Use our own pages to check bank details, voting links and ticket sellers. This website does not take payments or votes.',
  },
  {
    title: 'Photos and stories need permission',
    copy: 'We only share someone’s face or personal story here once they have agreed to it. We take extra care with children and anyone who is vulnerable.',
  },
  {
    title: 'Before we take real forms or payments',
    copy: 'We will first put proper security in place and publish a full privacy notice that follows South African law.',
  },
]

export default function Privacy() {
  return (
    <>
      <PageHeader
        title="Privacy and staying safe online"
        intro="What this website does with your information, and how to look after yourself online."
        breadcrumbs={[{ label: 'Privacy' }]}
      />
      <Section aria-label="Privacy and safety">
        <DetailList items={guidance} />
      </Section>
      <CallToAction
        id="privacy-next-title"
        title="Not sure if something is really from us?"
        copy="Ask us before you click, pay or share anything."
      >
        <ButtonLink to="/contact">See our own pages</ButtonLink>
      </CallToAction>
    </>
  )
}
