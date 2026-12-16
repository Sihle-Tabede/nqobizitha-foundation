import { ButtonLink, LinkList, PageHeader, Section } from '../components/ui'

const suggestions = [
  { title: 'What we do', to: '/programmes' },
  { title: 'Campaigns', to: '/campaigns' },
  { title: 'Community awards', to: '/awards' },
  { title: 'Ask for help', to: '/request-assistance' },
  { title: 'Contact us', to: '/contact' },
]

export default function NotFound() {
  return (
    <>
      <PageHeader
        title="We can’t find that page"
        intro="The link may be old, or there may be a typing mistake in the address."
      >
        <ButtonLink to="/" variant="onDark">
          Go to the homepage
        </ButtonLink>
      </PageHeader>
      <Section aria-labelledby="not-found-title">
        <h2 id="not-found-title" className="section-title">
          Were you looking for one of these?
        </h2>
        <LinkList items={suggestions} className="mt-6 max-w-3xl" />
      </Section>
    </>
  )
}
