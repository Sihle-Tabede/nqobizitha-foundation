import { useState } from 'react'
import {
  Button,
  ButtonLink,
  CallToAction,
  Card,
  FactList,
  Field,
  InlineError,
  Input,
  Label,
  PageHeader,
  Points,
  Section,
  SectionHeading,
  Select,
  StatusBanner,
} from '../components/ui'
import { formatCurrency } from '../lib/format'
import { useCampaigns } from '../lib/published'

const amounts = [100, 250, 500, 1000]

const helpNow = [
  {
    title: 'Share the campaign',
    copy: 'Send it to someone who might care about it as much as you do.',
    link: { to: '/campaigns', label: 'Go to the campaign' },
  },
  {
    title: 'Give your time',
    copy: 'We need hands at events, mentors and people with useful skills.',
    link: { to: '/get-involved#volunteer', label: 'Volunteer' },
  },
  {
    title: 'Bring your workplace in',
    copy: 'Businesses can help with transport, equipment, a venue or funding.',
    link: { to: '/get-involved#partner', label: 'Partner with us' },
  },
]

export default function Donate() {
  const [campaign] = useCampaigns()
  const [amount, setAmount] = useState('250')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  function changeAmount(value) {
    setAmount(String(value))
    setError('')
  }

  function submit(event) {
    event.preventDefault()
    const value = Number(amount)
    if (!Number.isInteger(value) || value < 10 || value > 1000000) {
      setError('Enter a whole amount from R10 to R1 000 000.')
      document.getElementById('donation-amount')?.focus()
      return
    }
    setDone(true)
    requestAnimationFrame(() => document.getElementById('donation-result')?.focus())
  }

  return (
    <>
      <PageHeader
        title="You can’t donate online yet"
        intro="We still have to confirm how payments will be handled. Here is what you can do now, and a look at how giving will work."
        breadcrumbs={[{ label: 'Campaigns', to: '/campaigns' }, { label: 'Support a cause' }]}
      />

      <Section aria-labelledby="help-now-title">
        <SectionHeading id="help-now-title" title="What you can do today" />
        <Points items={helpNow} className="mt-8" />
        <StatusBanner tone="warning" title="Be careful with your money" className="mt-10">
          Never send money to a bank account or link that you can’t check with us first. This
          website does not take payments.
        </StatusBanner>
      </Section>

      <Section
        tone="tint"
        aria-labelledby="giving-title"
        containerClassName="grid gap-8 lg:grid-cols-2 lg:gap-14"
      >
        <div>
          <SectionHeading
            id="giving-title"
            title="How giving will work"
            copy="Try it out. It’s only an example, so no money is taken and nothing is saved."
          />
          {campaign && (
            <FactList
              className="mt-6"
              facts={[
                ['Campaign', campaign.title],
                ['Raised for', campaign.purpose],
                ['Goal', campaign.goal && formatCurrency(campaign.goal)],
              ].filter(([, value]) => value)}
            />
          )}
        </div>

        <Card as="div">
          {done ? (
            <div id="donation-result" tabIndex={-1}>
              <h3 className="font-display text-2xl">Thanks for trying it out</h3>
              <p className="mt-3 text-ink-muted">
                You chose {formatCurrency(Number(amount))}. No money was taken, and we didn’t ask
                for or keep any details about you.
              </p>
              <Button variant="secondary" className="mt-6" onClick={() => setDone(false)}>
                Try another amount
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="grid gap-6">
              <Field>
                <Label htmlFor="donation-cause">What would you like to support?</Label>
                <Select id="donation-cause">
                  {campaign && <option>{campaign.title}</option>}
                  <option>The foundation’s general work</option>
                </Select>
              </Field>

              <fieldset>
                <legend className="label">Choose an amount</legend>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {amounts.map(value => (
                    <button
                      type="button"
                      key={value}
                      onClick={() => changeAmount(value)}
                      aria-pressed={Number(amount) === value}
                      className={`min-h-12 rounded-sm border px-3 font-bold tabular-nums transition-colors duration-fast ${
                        Number(amount) === value
                          ? 'border-primary-700 bg-primary-700 text-ink-inverse'
                          : 'border-border-strong bg-surface hover:border-primary-700 hover:bg-primary-50'
                      }`}
                    >
                      {formatCurrency(value)}
                    </button>
                  ))}
                </div>
              </fieldset>

              <Field>
                <Label htmlFor="donation-amount">Or type your own, in rand</Label>
                <Input
                  id="donation-amount"
                  type="number"
                  min="10"
                  max="1000000"
                  step="1"
                  inputMode="numeric"
                  value={amount}
                  invalid={Boolean(error)}
                  aria-describedby={error ? 'donation-amount-error' : undefined}
                  onChange={event => changeAmount(event.target.value)}
                />
                <InlineError id="donation-amount-error">{error}</InlineError>
              </Field>

              <div>
                <Button type="submit" fullWidth>
                  See what happens next
                </Button>
                <p className="mt-3 text-center text-sm text-ink-muted">
                  Example only. No money will be taken.
                </p>
              </div>
            </form>
          )}
        </Card>
      </Section>

      <CallToAction
        id="donate-next-title"
        title="Want to know when giving opens?"
        copy="We’ll say so on our own pages. If you hear it anywhere else, check with us first."
      >
        <ButtonLink to="/contact">See our pages</ButtonLink>
      </CallToAction>
    </>
  )
}
