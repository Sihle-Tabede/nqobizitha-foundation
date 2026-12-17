import {
  ButtonLink,
  CallToAction,
  DetailList,
  PageHeader,
  Points,
  Section,
  SectionHeading,
  StatusBanner,
  TextLink,
} from '../components/ui'
import { votingRules as rules } from '../data/votingRules'
import { formatCurrency } from '../lib/format'

const price = formatCurrency(rules.pricePerVote)

const shortVersion = [
  {
    title: 'Anyone can vote',
    copy: `A vote costs ${price}. You don’t need an account, and you can vote as often as you like.`,
  },
  {
    title: 'Counted the moment you pay',
    copy: 'Your votes count as soon as the payment goes through. Nothing is counted first and taken away later.',
  },
  {
    title: 'Anyone can check',
    copy: 'After the awards, every vote goes into a public list without names, so anyone can add up the result.',
  },
]

const fullRules = [
  {
    id: 'who-can-vote',
    title: 'Who can vote',
    copy: 'Anyone, from anywhere. You don’t need an account, an ID number or proof of address, and you don’t have to live in uPhongolo. You can vote for more than one nominee, in as many categories as you like.',
  },
  {
    id: 'cost',
    title: 'What a vote costs',
    copy: `${price} a vote, the same for everyone. You buy votes in one payment: at least ${rules.minimumVotes} (${formatCurrency(rules.minimumVotes * rules.pricePerVote)}) and up to ${rules.maximumVotes} (${formatCurrency(rules.maximumVotes * rules.pricePerVote)}). The smallest amount stops bank fees swallowing your money, and the largest limits what a stolen card could do.`,
    note: 'After the awards, we’ll publish what the voting money raised and what it paid for.',
  },
  {
    id: 'paying',
    title: 'How you pay',
    copy: 'Only on our own voting page, through a registered payment provider: by card, instant EFT or a scan-to-pay app. You never pay into anyone’s personal account, and you never send anyone a proof-of-payment slip. We never see your card or bank details.',
  },
  {
    id: 'counted',
    title: 'When your vote counts',
    copy: `As soon as the payment provider confirms your payment, which usually takes seconds. You get a reference code straight away. If the payment fails, nothing is counted and you aren’t charged. If it isn’t finished within ${rules.paymentMinutes} minutes, it’s dropped. Because we only count votes once the money is in, there is nothing to cancel later.`,
    note: 'The one exception: if a bank reverses a payment after it went through, those votes come off, and the public list says so.',
  },
  {
    id: 'live-count',
    title: 'The live count',
    copy: `While voting is open, anyone can see the count in every category. It’s hidden for the last ${rules.hiddenHours} hours before voting closes, until the winners are announced at the awards night. This is decided before voting opens and is the same for everyone. Votes made while the count is hidden are marked in the public list, so you can see exactly what came in.`,
  },
  {
    id: 'closing',
    title: 'When voting closes',
    copy: `At ${rules.closingTime} on the closing day. Once voting opens, that time doesn’t move. Payments that go through after it aren’t counted, and the money goes back automatically.`,
    note: 'The only reason we would ever extend voting is a breakdown, such as the payment provider being down for hours. If that happens, we’ll say so here and on Facebook, with the reason and the new time, before the old time passes.',
  },
  {
    id: 'sealed',
    title: 'Sealing the count',
    copy: 'The moment voting closes, we publish a fingerprint of the full list of votes, here and on Facebook. If anyone changed even one vote after that, the list wouldn’t match its fingerprint any more. Before the awards night, someone who doesn’t work on the vote checks every counted vote against the payment provider’s records. The money received has to match the votes exactly.',
  },
  {
    id: 'results',
    title: 'Results',
    copy: 'The winners are announced at the awards night. The next day, the count for every nominee goes up on the results page, with the full list of votes: the reference code, when it came in, the nominee, the number of votes and whether it counted. Anyone can download it and add it up.',
  },
  {
    id: 'questions',
    title: 'Questions about the count',
    copy: `If something doesn’t look right, contact us within ${rules.queryDays} days of the results going up, with your reference code if you have one. Someone who didn’t run the vote will look into it and reply within ${rules.replyWorkingDays} working days. We publish what we found on the results page, without anyone’s personal details.`,
  },
  {
    id: 'refunds',
    title: 'Refunds',
    copy: 'Your money goes back the way you paid if your payment goes through after voting closes, or if your nominee withdraws or is removed before voting closes. Votes can’t be moved from one nominee to another.',
  },
  {
    id: 'privacy',
    title: 'Your privacy',
    copy: `The public list never shows your name, phone number, email address or bank details. If you give us a phone number or email address, we only use it to send your receipt and to answer your questions about your vote, and we delete it ${rules.contactDeleteDays} days after the results are final.`,
    note: <TextLink to="/privacy">How we look after your information</TextLink>,
  },
  {
    id: 'who-runs-it',
    title: 'Who runs the vote',
    copy: 'The foundation owns the voting system and every record in it, even when a technical partner runs it for us. Nobody can add, change or remove a vote by hand: not the founder, not our team, and not the technical partner. Every change anyone makes to the settings is recorded with their name, the time and the reason.',
  },
  {
    id: 'staying-safe',
    title: 'Staying safe',
    copy: 'We will never ask you to pay into a personal account, to send a slip, or to share a one-time PIN. Only vote on our own website. If someone offers to vote for you in exchange for money, don’t pay them.',
  },
]

export default function VotingRules() {
  return (
    <>
      <PageHeader
        title="Voting rules"
        intro="What a vote costs, when it counts, and how anyone can check the result. We publish the rules before voting opens, and they don’t change once it starts."
        breadcrumbs={[{ label: 'Awards', to: '/awards' }, { label: 'Voting rules' }]}
      />

      <Section aria-labelledby="rules-short-title">
        <StatusBanner title="These rules are a proposal" className="mb-12">
          The foundation still has to approve them, and you can’t vote on this website yet.
        </StatusBanner>
        <SectionHeading id="rules-short-title" title="The short version" />
        <Points className="mt-8" items={shortVersion} />
      </Section>

      <Section tone="tint" aria-labelledby="rules-full-title">
        <SectionHeading
          id="rules-full-title"
          title="The full rules"
          copy="Every awards, these are published before voting opens and stay the same until the results are final."
        />
        <DetailList className="mt-8" items={fullRules} />
      </Section>

      <CallToAction
        id="rules-next-title"
        title="See it for yourself"
        copy="Make a practice vote, then look it up the way any voter could."
      >
        <ButtonLink to="/awards/vote">Try a practice vote</ButtonLink>
        <ButtonLink to="/awards/results" variant="secondary">
          See how results will look
        </ButtonLink>
      </CallToAction>
    </>
  )
}
