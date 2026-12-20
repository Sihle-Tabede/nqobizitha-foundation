import {
  ButtonLink,
  CallToAction,
  DetailList,
  Image,
  PageHeader,
  Section,
  SectionHeading,
  TextLink,
} from '../components/ui'
import { site, socialLinks } from '../data/site'
import { useFoundation } from '../lib/published'

const values = [
  {
    title: 'Treat people with respect',
    copy: 'Asking for help is hard enough. We use plain words, keep private things private, and never make a family tell its story in public.',
  },
  {
    title: 'Show where support goes',
    copy: 'If you give to a campaign, you should be able to see what it is for and how it is going.',
  },
  {
    title: 'Do it together',
    copy: 'Families, young people, volunteers, donors and sponsors all have a part in this. Nobody is just watching.',
  },
]

export default function About() {
  const { description, mission, vision } = useFoundation()
  const purpose = [
    { title: 'Our mission', copy: mission },
    { title: 'Our vision', copy: vision },
  ].filter(item => item.copy)
  return (
    <>
      <PageHeader
        title="A local foundation, for the people of uPhongolo"
        intro={description || site.about}
        breadcrumbs={[{ label: 'About' }]}
      />

      <Section aria-labelledby="about-story-title">
        <div className="grid gap-6 lg:grid-cols-[1fr_2fr] lg:gap-14">
          <SectionHeading id="about-story-title" title="Our story" />
          <div className="max-w-2xl space-y-4 text-lg">
            <p>
              We raise money for families after a disaster, run a boxing tournament and community
              awards, and speak up for better access to education and skills training in uPhongolo.
            </p>
            <p>
              Most of this has grown by word of mouth and on social media. This website puts it in
              one place, so that a parent, a young person, a volunteer or a sponsor can see what is
              happening and find out what to do next.
            </p>
          </div>
        </div>
        <figure className="mt-10 lg:mt-14">
          <Image
            src="/images/activities/walk-hills.webp"
            sources={[
              {
                media: '(max-width: 639px)',
                srcSet: '/images/activities/walk-hills-4x3.webp',
                width: 553,
                height: 415,
              },
            ]}
            alt="Homesteads among green hills, with blue hills behind them and a soft peach sunset"
            width="1070"
            height="415"
            className="aspect-[4/3] w-full rounded-card object-cover sm:aspect-[21/9]"
          />
          <figcaption className="mt-3 text-sm text-ink-muted">
            Hills and homesteads, photographed on one of our walks.
          </figcaption>
        </figure>
      </Section>

      {purpose.length > 0 && (
        <Section
          aria-label="Our mission and vision"
          containerClassName="grid gap-10 md:grid-cols-2 lg:gap-14"
        >
          {purpose.map(item => (
            <div key={item.title} className="border-t-2 border-primary-700 pt-5">
              <h2 className="text-2xl">{item.title}</h2>
              <p className="mt-3 whitespace-pre-line text-lg">{item.copy}</p>
            </div>
          ))}
        </Section>
      )}

      <Section tone="tint" aria-labelledby="about-values-title">
        <SectionHeading id="about-values-title" title="What matters to us" />
        <DetailList items={values} className="mt-8" />
      </Section>

      <Section
        tone="dark"
        aria-labelledby="about-founder-title"
        containerClassName="grid gap-6 lg:grid-cols-[1fr_2fr] lg:gap-14"
      >
        <p className="text-lg text-ink-inverse-muted">Our founder</p>
        <div>
          <h2 id="about-founder-title" className="text-3xl">
            Sindiswa Sthole Nqobizitha “Nqoba” Thabede
          </h2>
          <p className="mt-4 max-w-2xl text-lg text-ink-inverse-muted">
            Nqoba is a teacher, author, actor, entrepreneur, motivational speaker and digital
            creator. Through the foundation, Nqoba brings people together to help families in need,
            runs activities for young people, and speaks up for better access to education and
            skills in uPhongolo.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href={socialLinks.facebook} variant="onDark">
              Nqoba on Facebook
            </ButtonLink>
            <ButtonLink href={socialLinks.instagram} variant="onDarkOutline">
              Nqoba on Instagram
            </ButtonLink>
          </div>
        </div>
      </Section>

      <Section
        aria-label="What we are asking for, and our work in the news"
        containerClassName="grid gap-10 md:grid-cols-2 lg:gap-14"
      >
        <div className="border-t-2 border-primary-700 pt-5">
          <h2 className="text-2xl">A TVET college in uPhongolo</h2>
          <p className="mt-3 text-ink-muted">
            One thing we keep asking for is a TVET college and skills centres here at home. More
            training nearby would give young people a better chance of finding work.
          </p>
          <p className="mt-2">
            <TextLink href={socialLinks.educationPetition}>See the petition</TextLink>
          </p>
        </div>
        <div className="border-t-2 border-primary-700 pt-5">
          <h2 className="text-2xl">In the news</h2>
          <p className="mt-3 text-ink-muted">
            In December 2024 the Zululand Observer wrote about our community awards and the good
            deeds behind them.
          </p>
          <p className="mt-2">
            <TextLink href={socialLinks.recognitionArticle}>Read the story</TextLink>
          </p>
        </div>
      </Section>

      <CallToAction
        id="about-next-title"
        title="Want to be part of it?"
        copy="There is room for your time, your skills, your business or your ideas."
      >
        <ButtonLink to="/get-involved">Get involved</ButtonLink>
        <ButtonLink to="/governance" variant="secondary">
          How we are run
        </ButtonLink>
      </CallToAction>
    </>
  )
}
