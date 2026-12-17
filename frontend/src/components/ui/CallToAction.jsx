import Section from './Section'

/**
 * Closing band of a page with one clear next step.
 * @param {{id: string, title: string, copy?: React.ReactNode, children?: React.ReactNode}} props
 */
export default function CallToAction({ id, title, copy, children }) {
  return (
    <Section
      tone="sand"
      aria-labelledby={id}
      containerClassName="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-12"
    >
      <div>
        <h2 id={id} className="section-title">
          {title}
        </h2>
        {copy && <p className="mt-3 max-w-2xl text-base">{copy}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </Section>
  )
}
