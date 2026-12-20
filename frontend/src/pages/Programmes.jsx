import { useState } from 'react'
import {
  ButtonLink,
  CallToAction,
  FilterChips,
  PageHeader,
  Photo,
  Section,
  TextLink,
} from '../components/ui'
import { useProgrammes } from '../lib/published'

const themes = [
  { value: 'all', label: 'Everything' },
  { value: 'relief', label: 'Families' },
  { value: 'youth', label: 'Youth' },
  { value: 'education', label: 'Education' },
  { value: 'sport', label: 'Sport' },
  { value: 'community', label: 'Community' },
]

export default function Programmes() {
  const programmes = useProgrammes()
  const [theme, setTheme] = useState('all')
  const visible = theme === 'all' ? programmes : programmes.filter(item => item.theme === theme)

  return (
    <>
      <PageHeader
        title="What we do, and who it’s for"
        intro="Some of our work is urgent, like helping a family after a fire. Some of it takes years, like getting a college closer to home."
        breadcrumbs={[{ label: 'Our work' }]}
      >
        <ButtonLink to="/activities" variant="onDarkOutline">
          See our events
        </ButtonLink>
      </PageHeader>

      <Section aria-label="Areas of work">
        <FilterChips label="Show work for" options={themes} value={theme} onChange={setTheme} />
        <p className="mt-3 text-sm text-ink-muted" role="status">
          Showing {visible.length} of {programmes.length}
        </p>
        <div className="mt-6 divide-y divide-border border-y border-border">
          {visible.map(
            ({ id, title, description, photo, link: { label, ...destination } }, index) => (
              <article
                key={id}
                id={id}
                className="grid gap-x-10 gap-y-3 py-8 md:grid-cols-[1fr_16rem] lg:grid-cols-[4fr_5fr_4fr] lg:py-10"
              >
                <h2 className="text-2xl md:col-start-1">{title}</h2>
                <div className="md:col-start-1 lg:col-start-2">
                  <p className="max-w-xl">{description}</p>
                  <p className="mt-2">
                    <TextLink {...destination}>{label}</TextLink>
                  </p>
                </div>
                {photo && (
                  <div className="mt-3 md:col-start-2 md:row-span-2 md:row-start-1 md:mt-0 lg:col-start-3 lg:row-span-1">
                    <Photo
                      photo={photo}
                      sizes="(min-width: 1024px) 380px, (min-width: 768px) 256px, 100vw"
                      loading={index === 0 ? 'eager' : 'lazy'}
                    />
                  </div>
                )}
              </article>
            ),
          )}
        </div>
      </Section>

      <CallToAction
        id="programmes-next-title"
        title="Not sure where you fit in?"
        copy="You can volunteer, sponsor an activity, back a campaign, or tell us about an opportunity for someone here."
      >
        <ButtonLink to="/get-involved">Get involved</ButtonLink>
      </CallToAction>
    </>
  )
}
