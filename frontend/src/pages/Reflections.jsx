import { ButtonLink, CallToAction, PageHeader, Section } from '../components/ui'
import { useReflections } from '../lib/published'

export default function Reflections() {
  const reflections = useReflections()
  return (
    <>
      <PageHeader
        title="Why we do this"
        intro="What we believe, in our own words."
        breadcrumbs={[{ label: 'About', to: '/about' }, { label: 'Why we do this' }]}
      />
      <Section aria-label="What we believe">
        <div className="divide-y divide-border border-y border-border">
          {reflections.map(({ id, title, summary, prompt }) => (
            <article
              key={id}
              className="grid gap-4 py-10 lg:grid-cols-[1fr_2fr] lg:gap-14 lg:py-12"
            >
              <h2 className="max-w-sm text-3xl">{title}</h2>
              <div className="max-w-2xl">
                <p className="whitespace-pre-line text-lg">{summary}</p>
                {prompt && <p className="mt-5 text-lg font-bold text-accent-700">{prompt}</p>}
              </div>
            </article>
          ))}
        </div>
        <p className="mt-6 max-w-2xl text-ink-muted">
          These are our words, not quotes from people we have helped. We won’t share anyone’s name,
          face or story without their permission.
        </p>
      </Section>
      <CallToAction
        id="reflections-next-title"
        title="Do you have a story about this community?"
        copy="Or someone you think deserves a thank-you? We would like to hear it."
      >
        <ButtonLink to="/contact">Tell us about it</ButtonLink>
      </CallToAction>
    </>
  )
}
