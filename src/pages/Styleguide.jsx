import { useState } from 'react'
import {
  Accordion,
  Badge,
  Button,
  ButtonLink,
  CallToAction,
  Checkbox,
  CloseIcon,
  DetailList,
  Dialog,
  EmptyState,
  FactList,
  Field,
  FilterBar,
  FilterChips,
  HelperText,
  Icon,
  IconButton,
  InlineError,
  Input,
  Label,
  LinkList,
  PageHeader,
  Points,
  Radio,
  Section,
  SectionHeading,
  Select,
  ShareBar,
  StatusBanner,
  Steps,
  Textarea,
  TextLink,
  Timeline,
} from '../components/ui'
import * as icons from '../components/ui/icons'

const chipOptions = [
  { value: 'all', label: 'Everything' },
  { value: 'sport', label: 'Sport' },
]

export default function Styleguide() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [chip, setChip] = useState('all')

  return (
    <>
      <PageHeader
        title="Component library"
        intro="Every shared piece of the website on one page. It only appears when the styleguide flag is switched on."
        breadcrumbs={[{ label: 'Component library' }]}
      >
        <ButtonLink to="/" variant="onDark">
          On dark
        </ButtonLink>
        <ButtonLink to="/" variant="onDarkOutline">
          On dark, outline
        </ButtonLink>
      </PageHeader>

      <Section>
        <SectionHeading
          title="Buttons and links"
          copy="One main button per section. Links that sit in a sentence use the inline style."
        />
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button size="sm">Small</Button>
          <Button disabled>Disabled</Button>
          <IconButton label="Close example">
            <Icon icon={CloseIcon} size="lg" />
          </IconButton>
          <TextLink to="/">Text link</TextLink>
          <TextLink href="https://example.org">Link to another website</TextLink>
          <TextLink href="https://www.facebook.com/">A link to Facebook</TextLink>
        </div>
      </Section>

      <Section>
        <SectionHeading
          title="Icons"
          copy="One icon for each idea, named for what it means. Brand marks only go on links to that brand."
        />
        <ul className="mt-6 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(icons).map(([name, glyph]) => (
            <li key={name} className="flex min-h-11 items-center gap-3">
              <Icon icon={glyph} size="lg" className="text-primary-700" />
              <code className="text-sm">{name}</code>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="tint">
        <SectionHeading title="Notices and badges" />
        <div className="mt-6 grid gap-3">
          <StatusBanner>Nominating and voting are not open.</StatusBanner>
          <StatusBanner tone="info" title="Good to know">
            Something useful that is not urgent.
          </StatusBanner>
          <StatusBanner tone="success" title="Done">
            Something worked.
          </StatusBanner>
          <StatusBanner tone="warning" title="Be careful">
            Something to check before you go on.
          </StatusBanner>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          <Badge>Neutral</Badge>
          <Badge tone="preview">Preview</Badge>
          <Badge tone="info">Information</Badge>
          <Badge tone="success">Confirmed</Badge>
          <Badge tone="warning">To be confirmed</Badge>
          <Badge tone="danger">Missing</Badge>
        </div>
      </Section>

      <Section>
        <SectionHeading title="Lists" />
        <LinkList
          className="mt-6"
          items={[
            { title: 'A place to go', copy: 'What you will find there.', to: '/' },
            { title: 'Another place', copy: 'The whole row is the link.', to: '/about' },
          ]}
        />
        <Points
          className="mt-12"
          items={[
            {
              title: 'A short point',
              copy: 'One or two sentences.',
              link: { to: '/', label: 'A link' },
            },
            { title: 'A second point', copy: 'Order does not matter here.' },
            { title: 'A third point', copy: 'If it does, use steps.' },
          ]}
        />
        <Steps
          className="mt-12"
          steps={[
            { title: 'First', copy: 'Steps happen in order.' },
            { title: 'Then', copy: 'So they are numbered.' },
            { title: 'Last', copy: 'Three or four at most.' },
          ]}
        />
        <DetailList
          className="mt-12"
          items={[
            { title: 'A title', copy: 'The longer explanation sits next to it.' },
            {
              title: 'With a note',
              copy: 'Something we still have to publish.',
              note: <Badge tone="warning">To be confirmed</Badge>,
            },
          ]}
        />
        <div className="mt-12 grid gap-10 md:grid-cols-2">
          <FactList
            facts={[
              ['Route', 'Pongola to Durban'],
              ['Distance', '370+ km'],
            ]}
          />
          <Timeline
            items={[
              { label: 'Voting opens', date: '11 October 2026', iso: '2026-10-11' },
              { label: 'Awards night', date: '4 December 2026', iso: '2026-12-04' },
            ]}
          />
        </div>
        <Accordion
          className="mt-12"
          items={[
            { title: 'A question someone would ask', copy: 'The answer, in plain words.' },
            { title: 'A second question', copy: 'Another short answer.' },
          ]}
        />
      </Section>

      <Section tone="tint">
        <SectionHeading title="Filters and forms" />
        <FilterChips
          className="mt-6"
          label="Example filter"
          options={chipOptions}
          value={chip}
          onChange={setChip}
        />
        <FilterBar
          className="mt-6"
          query={query}
          onQueryChange={setQuery}
          searchLabel="Search"
          options={['All', 'Active']}
          value={filter}
          onValueChange={setFilter}
          filterLabel="Show"
        />
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <Field>
            <Label htmlFor="styleguide-name">Their name</Label>
            <HelperText id="styleguide-name-hint">The name people know them by.</HelperText>
            <Input
              id="styleguide-name"
              invalid
              aria-describedby="styleguide-name-hint styleguide-name-error"
            />
            <InlineError id="styleguide-name-error">
              Enter a name that is at least 3 letters long.
            </InlineError>
          </Field>
          <Field>
            <Label htmlFor="styleguide-select">Category</Label>
            <Select id="styleguide-select">
              <option>Choose a category</option>
            </Select>
          </Field>
          <Field>
            <Label htmlFor="styleguide-note">A longer answer</Label>
            <Textarea id="styleguide-note" />
          </Field>
          <div className="grid content-start gap-3">
            <Checkbox id="styleguide-check" label="A checkbox" description="With a short note." />
            <Radio id="styleguide-radio" name="styleguide-radio" label="A radio button" />
          </div>
        </div>
      </Section>

      <Section>
        <SectionHeading title="Nothing found, pop-ups and sharing" />
        <EmptyState className="mt-6 max-w-xl" />
        <div className="mt-8 flex flex-wrap items-center gap-6">
          <Button variant="secondary" onClick={() => setDialogOpen(true)}>
            Open the pop-up
          </Button>
          <ShareBar title="Component library" />
        </div>
        <Dialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          title="Pop-up"
          descriptionId="styleguide-dialog-copy"
        >
          <p id="styleguide-dialog-copy" className="p-5 sm:p-6">
            Press Escape or use the button to close it.
          </p>
        </Dialog>
      </Section>

      <CallToAction
        id="styleguide-cta"
        title="Closing band"
        copy="One clear next step at the end of a page."
      >
        <ButtonLink to="/">Next step</ButtonLink>
      </CallToAction>
    </>
  )
}
