import { activities, campaigns, heroPhotos } from '../data/content'
import { galleryItems, photoAlbums } from '../data/stories'
import { photoSizes, tallCampaignPhoto, wideHeroPhoto } from './photoSizes'

// For the screens where a <picture> falls back to its plain <img>.
const otherwise = media => `not all and ${media}`

const firstGalleryPhoto = photoAlbums
  .map(album => galleryItems.find(item => item.category === album.category))
  .find(Boolean)

const heroPhoto = heroPhotos[0]
const campaignPhoto = campaigns[0].photo
const activityPhoto = activities[0].photo

/*
 * On these pages the first photo is the largest thing on the first screen. On a slow
 * connection it shows sooner if it starts downloading together with the page's own
 * code instead of after it. Each entry repeats the files, sizes and screen widths
 * the page itself uses, so the browser fetches the very file the page will show.
 * src/test/performance.test.jsx checks that the two stay the same.
 */
export const leadPhotos = {
  '/': [
    { media: otherwise(wideHeroPhoto), srcSet: heroPhoto.srcSet, sizes: photoSizes.hero },
    { media: wideHeroPhoto, srcSet: heroPhoto.wideSrcSet, sizes: photoSizes.hero },
  ],
  '/campaigns': campaignPhoto.tall
    ? [
        { media: otherwise(tallCampaignPhoto), src: campaignPhoto.src },
        { media: tallCampaignPhoto, src: campaignPhoto.tall.src },
      ]
    : [{ src: campaignPhoto.src, srcSet: campaignPhoto.srcSet, sizes: photoSizes.campaign }],
  '/activities': [
    { src: activityPhoto.src, srcSet: activityPhoto.srcSet, sizes: photoSizes.activity },
  ],
  '/gallery': firstGalleryPhoto
    ? [{ src: firstGalleryPhoto.thumb || firstGalleryPhoto.photo }]
    : [],
}

/** Starts downloading the first photo of the page at `path`, if it has one. */
export function preloadLeadPhoto(path) {
  for (const choice of leadPhotos[path] || []) {
    const link = document.createElement('link')
    link.setAttribute('rel', 'preload')
    link.setAttribute('as', 'image')
    link.setAttribute('fetchpriority', 'high')
    if (choice.media) link.setAttribute('media', choice.media)
    // With a list of sizes, leave out href: a browser that can't choose from the
    // list would otherwise fetch a file the page might not use.
    if (choice.srcSet) {
      link.setAttribute('imagesrcset', choice.srcSet)
      if (choice.sizes) link.setAttribute('imagesizes', choice.sizes)
    } else link.setAttribute('href', choice.src)
    document.head.appendChild(link)
  }
}
