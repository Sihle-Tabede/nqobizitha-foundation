import Breadcrumbs from './Breadcrumbs'
import Container from './Container'

/**
 * Green band at the top of every inner page: where you are, what the page is, what to do next.
 * @param {{title: string, intro?: React.ReactNode, breadcrumbs?: Array<{label: string, to?: string}>, children?: React.ReactNode}} props
 */
export default function PageHeader({ title, intro, breadcrumbs, children }) {
  return (
    <header className="on-dark bg-primary-950">
      <Container className="pb-12 pt-4 sm:pb-14 lg:pb-16">
        <div className="min-h-11 text-ink-inverse-muted">
          {breadcrumbs && <Breadcrumbs items={[{ label: 'Home', to: '/' }, ...breadcrumbs]} />}
        </div>
        <h1 className="mt-4 max-w-3xl text-4xl sm:mt-6">{title}</h1>
        {intro && <p className="mt-4 max-w-2xl text-lg text-ink-inverse-muted">{intro}</p>}
        {children && <div className="mt-7 flex flex-wrap gap-3">{children}</div>}
      </Container>
    </header>
  )
}
