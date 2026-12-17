import { useMemo, useState } from 'react'
import PastWinners from '../components/PastWinners'
import {
  Button,
  ButtonLink,
  CallToAction,
  EmptyState,
  ExpandIcon,
  FilterBar,
  Icon,
  PageHeader,
  Section,
  SectionHeading,
  StatusBanner,
  Steps,
  TextLink,
  Timeline,
} from '../components/ui'
import { awardCategories2026, awardGroups2026 } from '@shared/awardCategories2026.js'
import { awards2026 } from '../data/content'
import { socialLinks } from '../data/site'
import { votingRules } from '../data/votingRules'
import { formatCurrency } from '../lib/format'

const [everyGroup] = awardGroups2026

const nominatingSteps = [
  {
    title: 'Sign in',
    copy: 'You will need an account, so that each nomination comes from a real person.',
  },
  {
    title: 'Tell us about them',
    copy: 'Choose a category, say who you are nominating, and what they have done.',
  },
  {
    title: 'We check it',
    copy: 'The organisers go through the rules before a nomination is accepted.',
  },
]

const votingSteps = [
  {
    title: 'Choose and pay',
    copy: `Pick a nominee and how many votes, at ${formatCurrency(votingRules.pricePerVote)} each. Pay on our page by card, instant EFT or a payment app.`,
  },
  {
    title: 'Counted straight away',
    copy: 'Your votes count the moment the payment goes through, and you get a reference code. Nothing is counted first and taken away later.',
  },
  {
    title: 'Check it',
    copy: 'Look up your vote with the code at any time. After the awards, the full list goes up, so anyone can add it up.',
  },
]

export default function Awards() {
  const [search, setSearch] = useState('')
  const [group, setGroup] = useState(everyGroup)
  const visible = useMemo(() => {
    const words = search.toLowerCase().trim()
    return awardCategories2026.filter(
      category =>
        (group === everyGroup || category.group === group) &&
        `${category.number} ${category.title} ${category.group}`.toLowerCase().includes(words),
    )
  }, [search, group])

  function clearFilters() {
    setSearch('')
    setGroup(everyGroup)
  }

  return (
    <>
      <PageHeader
        title={awards2026.title}
        intro="Every year these awards thank people in and around Pongola for what they do, while they are still here to hear it."
        breadcrumbs={[{ label: 'Awards' }]}
      >
        <ButtonLink to="#award-categories" variant="onDark">
          See the categories
        </ButtonLink>
        <ButtonLink href={socialLinks.awardsFacebook} variant="onDarkOutline">
          Awards on Facebook
        </ButtonLink>
      </PageHeader>

      <Section aria-labelledby="awards-dates-title">
        <StatusBanner title="You can’t nominate or vote on this website yet" className="mb-12">
          For nominees, voting and results, go to the awards page on Facebook. What you see here is
          the 2026 category list and a look at how it will work.
        </StatusBanner>
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
          <SectionHeading
            id="awards-dates-title"
            title="Dates for the 2026 awards"
            copy="This is the fifth edition. The awards were started by Nqobizitha Thabede."
          />
          <Timeline items={awards2026.milestones} />
        </div>
      </Section>

      <Section id="award-categories" tone="tint" aria-labelledby="award-categories-title">
        <SectionHeading
          id="award-categories-title"
          title="The 2026 categories"
          copy="Open a category to see who can be nominated. These rules are a draft and the organisers still have to approve them."
        />
        <FilterBar
          className="mt-8"
          query={search}
          onQueryChange={setSearch}
          searchLabel="Search for a category"
          options={awardGroups2026}
          value={group}
          onValueChange={setGroup}
          filterLabel="Type of award"
        />
        <p className="mt-3 text-sm text-ink-muted" role="status">
          Showing {visible.length} of {awardCategories2026.length} categories
        </p>

        {visible.length > 0 ? (
          <ul className="mt-5 divide-y divide-border border-y border-border">
            {visible.map(category => (
              <li key={category.number}>
                <details className="disclosure">
                  <summary className="py-3">
                    <span className="grid flex-1 grid-cols-[2.25rem_1fr] items-baseline gap-x-2 sm:grid-cols-[2.25rem_1fr_12rem]">
                      <span className="tabular-nums text-ink-muted">{category.number}</span>
                      <span className="text-lg font-bold">{category.title}</span>
                      <span className="col-start-2 text-sm text-ink-muted sm:col-start-3">
                        {category.group}
                      </span>
                    </span>
                    <Icon icon={ExpandIcon} size="lg" />
                  </summary>
                  <div className="max-w-3xl pb-6 sm:pl-[2.75rem]">
                    <ul className="list-disc space-y-2 pl-5 marker:text-accent-600">
                      {category.requirements.map(requirement => (
                        <li key={requirement}>{requirement}</li>
                      ))}
                    </ul>
                    <p className="mt-2">
                      <TextLink to={`/awards/nominate?category=${category.number}`}>
                        Try the nomination form for this category
                      </TextLink>
                    </p>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            className="mt-6 border border-border"
            title="No category matches that"
            copy="Try a shorter word, or look through the full list."
            action={
              <Button variant="secondary" onClick={clearFilters}>
                Show all categories
              </Button>
            }
          />
        )}
        <p className="mt-4 text-sm text-ink-muted">
          There is no category 14 on the 2026 list, so the numbers go from 13 to 15.
        </p>
      </Section>

      <Section aria-labelledby="awards-steps-title">
        <SectionHeading id="awards-steps-title" title="How nominating will work" />
        <Steps steps={nominatingSteps} />
        <div className="mt-9 flex flex-wrap gap-3">
          <ButtonLink to="/awards/nominate">Try the nomination form</ButtonLink>
        </div>
      </Section>

      <Section tone="tint" aria-labelledby="awards-voting-title">
        <SectionHeading
          id="awards-voting-title"
          title="How voting will work"
          copy="Anyone can vote, as often as they like. Every vote is paid for, counted the moment the money is in, and open for anyone to check."
        />
        <Steps steps={votingSteps} />
        <div className="mt-9 flex flex-wrap gap-3">
          <ButtonLink to="/awards/vote">Try a practice vote</ButtonLink>
          <ButtonLink to="/awards/rules" variant="secondary">
            Read the voting rules
          </ButtonLink>
        </div>
        <p className="mt-4">
          <TextLink to="/awards/check-vote">Check a vote</TextLink>
        </p>
      </Section>

      <Section
        aria-labelledby="awards-history-title"
        containerClassName="grid gap-6 lg:grid-cols-[1fr_2fr] lg:gap-14"
      >
        <SectionHeading
          id="awards-history-title"
          title="People thanked in 2024"
          copy="These names come from the Zululand Observer. It isn’t the full list of winners."
        />
        <div>
          <PastWinners />
        </div>
      </Section>

      <CallToAction
        id="awards-next-title"
        title="How will anyone know the count is right?"
        copy="After every awards, the count goes up with every vote behind it, without names, so anyone can add it up."
      >
        <ButtonLink to="/awards/results">See how results will look</ButtonLink>
      </CallToAction>
    </>
  )
}
