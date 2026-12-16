/**
 * Heading and optional introduction for a section. Always left-aligned.
 * @param {{title: string, copy?: React.ReactNode, id?: string, className?: string}} props
 */
export default function SectionHeading({ title, copy, id, className = '' }) {
  return (
    <div className={className}>
      <h2 id={id} className="section-title">
        {title}
      </h2>
      {copy && <p className="section-copy">{copy}</p>}
    </div>
  )
}
