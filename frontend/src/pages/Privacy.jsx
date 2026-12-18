import { ButtonLink, CallToAction, DetailList, PageHeader, Section } from '../components/ui'
import { ACCOUNTS_OPEN } from '../lib/accountsOpen'

// What we keep depends on whether accounts are open in this build (src/lib/accountsOpen.js).
const whatWeKeep = ACCOUNTS_OPEN
  ? [
      {
        title: 'Your account',
        copy: 'When you join, we keep your name, your email address and a scrambled copy of your password that can’t be turned back into it. We use them to sign you in and to write to you about what you send us, and never sell or share them. You can close your account from your account page, and we delete them.',
      },
      {
        title: 'What your browser remembers',
        copy: 'While you’re signed in, your browser keeps a cookie so you stay signed in. Scripts on the page can’t read it, and it ends when you sign out. If you switch on low-data mode, your browser remembers that too. It isn’t sent to us.',
      },
      {
        title: 'Nominations you send',
        copy: 'While nominations are open, we keep what you write about the person and who sent it, so the awards team can look at it. If you close your account, we keep the nomination but no longer link it to you.',
      },
      {
        title: 'Donations and votes',
        copy: 'You can’t send us a donation or a vote through this website yet. Anything you type into a practice form stays on your screen and is gone when you leave the page.',
      },
    ]
  : [
      {
        title: 'We don’t collect your details here',
        copy: 'You can’t send us a form, a donation or a vote through this website yet. Anything you type into a practice form stays on your screen and is gone when you leave the page.',
      },
      {
        title: 'What your browser remembers',
        copy: 'If you switch on low-data mode, your browser remembers it for next time. If you look around as a guest, it remembers that for up to two hours. Neither is sent to us.',
      },
    ]

const guidance = [
  ...whatWeKeep,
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
    title: ACCOUNTS_OPEN
      ? 'Before we take payments or votes'
      : 'Before we take real forms or payments',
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
