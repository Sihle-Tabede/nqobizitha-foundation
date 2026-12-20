import { Photo, TextLink } from './ui'
import { photoSizes } from '../lib/photoSizes'

/**
 * One event with its photo. Set `priority` on the first card of a page only.
 * @param {{activity: {title: string, when: string, location: string, description: string, photo: object, link: {to?: string, href?: string, label: string}}, priority?: boolean}} props
 */
export default function ActivityCard({ activity, priority = false }) {
  const { label, ...destination } = activity.link
  return (
    <article className="flex flex-col">
      {activity.photo && (
        <Photo photo={activity.photo} sizes={photoSizes.activity} priority={priority} />
      )}
      <h3 className="mt-5 text-xl">{activity.title}</h3>
      <dl className="mt-3 text-base text-ink-muted">
        <div>
          <dt className="inline font-bold text-ink">When: </dt>
          <dd className="inline">{activity.when}</dd>
        </div>
        <div>
          <dt className="inline font-bold text-ink">Where: </dt>
          <dd className="inline">{activity.location}</dd>
        </div>
      </dl>
      <p className="mt-3">{activity.description}</p>
      <p className="mt-2">
        <TextLink {...destination}>{label}</TextLink>
      </p>
    </article>
  )
}
