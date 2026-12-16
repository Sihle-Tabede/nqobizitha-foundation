import { ButtonLink, PageHeader, Section, SectionHeading, StatusBanner } from '../components/ui'
import { socialLinks } from '../data/site'

// National numbers, checked against the Western Cape Government's emergency page.
const emergencyNumbers = [
  { number: '10111', label: 'Police' },
  { number: '10177', label: 'Ambulance' },
  { number: '112', label: 'Any emergency, from a cellphone' },
]

const haveReady = [
  'A few words about what you need',
  'The area you live in, but not your street address',
  'A safe way for us to get back to you',
]

const keepPrivate = [
  'ID numbers and copies of documents',
  'Bank details',
  'Your exact address',
  'Private details about your family, especially children',
]

function PlainList({ items }) {
  return (
    <ul className="mt-4 list-disc space-y-2 pl-5 text-lg marker:text-accent-600">
      {items.map(item => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

export default function RequestAssistance() {
  return (
    <>
      <PageHeader
        title="Asking for help"
        intro="It takes courage to ask. You should never have to tell your story in public to get help."
        breadcrumbs={[{ label: 'Contact', to: '/contact' }, { label: 'Ask for help' }]}
      >
        <ButtonLink href={socialLinks.facebook} variant="onDark">
          Message us on Facebook
        </ButtonLink>
      </PageHeader>

      <Section containerClassName="grid gap-12 lg:grid-cols-[2fr_1fr] lg:items-start lg:gap-14">
        {/* First on a phone, beside the text on a wide screen. */}
        <aside
          className="rounded-card border-2 border-danger bg-danger-50 p-6 lg:order-last"
          aria-labelledby="emergency-title"
        >
          <h2 id="emergency-title" className="text-2xl">
            In danger right now?
          </h2>
          <p className="mt-2">We’re not an emergency service. Please call:</p>
          <dl className="mt-4 divide-y divide-border border-y border-border">
            {emergencyNumbers.map(({ number, label }) => (
              <div key={number} className="flex items-center justify-between gap-4 py-1">
                <dt>{label}</dt>
                <dd>
                  <a
                    href={`tel:${number}`}
                    aria-label={`Call ${number}, ${label}`}
                    className="inline-flex min-h-11 min-w-11 items-center justify-end text-xl font-bold tabular-nums text-danger underline underline-offset-4"
                  >
                    {number}
                  </a>
                </dd>
              </div>
            ))}
          </dl>
        </aside>

        <div className="space-y-12">
          <SectionHeading
            title="How to reach us"
            copy="We don’t take requests through this website yet. For now, send us a private message on Facebook and ask who you can speak to. You don’t have to explain everything in the first message."
          />
          <div className="grid gap-10 sm:grid-cols-2">
            <div>
              <h2 className="text-2xl">What to have ready</h2>
              <PlainList items={haveReady} />
            </div>
            <div>
              <h2 className="text-2xl">What to keep private</h2>
              <PlainList items={keepPrivate} />
            </div>
          </div>
          <StatusBanner tone="info" title="Never in a public comment">
            Wait until we have agreed on a private way to talk before you share anything sensitive.
          </StatusBanner>
        </div>
      </Section>
    </>
  )
}
