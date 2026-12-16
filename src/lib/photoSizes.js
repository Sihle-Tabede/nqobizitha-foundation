/*
 * How wide some photos show on screen, for the `sizes` attribute. The pages and the
 * early downloads in leadPhotos.js both use these, so the browser picks the same file
 * for both and never downloads two.
 */
export const photoSizes = {
  hero: '100vw',
  campaign: '(min-width: 1280px) 530px, (min-width: 768px) 45vw, 100vw',
  activity: '(min-width: 1024px) 400px, (min-width: 768px) 33vw, 100vw',
}

/** Screens where the campaign card's frame is upright and shows the full upright photo. */
export const tallCampaignPhoto = '(min-width: 768px)'

/** Screens where the homepage photo fills the whole top of the page. */
export const wideHeroPhoto = '(min-width: 1024px)'
