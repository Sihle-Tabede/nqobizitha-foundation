import { FactList, Photo } from './ui'
import { formatCurrency } from '../lib/format'
import { photoSizes, tallCampaignPhoto } from '../lib/photoSizes'

/**
 * One campaign: photo, who it is for, the facts, then whatever actions the page passes in.
 * The photo frame is landscape on phones and upright on wider screens, so wide screens
 * get the full upright photo (`photo.tall`) and phones the smaller landscape crop.
 * @param {{campaign: object, title?: string, titleId?: string, priority?: boolean, children?: React.ReactNode}} props
 */
export default function CampaignCard({
  campaign,
  title = campaign.title,
  titleId,
  priority = false,
  children,
}) {
  const { photo } = campaign
  const tall = photo?.tall
  return (
    <article
      className={`grid gap-8 ${photo ? 'md:grid-cols-[5fr_6fr] md:items-center lg:gap-14' : ''}`}
    >
      {photo && (
        <Photo
          photo={photo}
          className="aspect-[4/3] md:aspect-[4/5]"
          sizes={photoSizes.campaign}
          priority={priority}
          sources={
            tall && [
              {
                media: tallCampaignPhoto,
                srcSet: tall.src,
                width: tall.width,
                height: tall.height,
              },
            ]
          }
        />
      )}
      <div>
        <h2 id={titleId} className="section-title">
          {title}
        </h2>
        <p className="section-copy">{campaign.description}</p>
        <FactList
          className="mt-6"
          facts={[
            ['Where it’s at', campaign.phase],
            ['Route', campaign.route],
            ['Distance', campaign.distance],
            ['Goal', campaign.goal && formatCurrency(campaign.goal)],
            ['Raised for', campaign.purpose],
          ].filter(([, value]) => value)}
        />
        {children && <div className="mt-7 flex flex-wrap gap-3">{children}</div>}
      </div>
    </article>
  )
}
