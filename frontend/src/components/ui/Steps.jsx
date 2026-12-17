/**
 * Numbered steps for things that really do happen in order.
 * @param {{steps: Array<{title: string, copy: string}>, className?: string}} props
 */
export default function Steps({ steps = [], className = 'mt-8' }) {
  return (
    <ol className={`grid gap-x-10 gap-y-8 md:grid-cols-3 ${className}`}>
      {steps.map((step, index) => (
        <li key={step.title} className="border-t-2 border-primary-700 pt-4">
          <h3 className="text-xl">
            <span className="mr-1 text-accent-700">{index + 1}.</span> {step.title}
          </h3>
          <p className="mt-2 text-ink-muted">{step.copy}</p>
        </li>
      ))}
    </ol>
  )
}
