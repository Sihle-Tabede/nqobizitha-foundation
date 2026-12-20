import { socialLinks } from './site'

export const awards2026 = {
  edition: '5th Annual Awards',
  year: 2026,
  title: 'Umuntu Ubongwa Esaphila Awards',
  tagline: 'Honouring people while they are still here to feel the appreciation.',
  description:
    'An annual community recognition programme founded by Nqobizitha Thabede to celebrate living individuals, organisations and businesses whose work creates positive impact and community pride.',
  milestones: [
    { label: 'Nominees announced', date: '5 October 2026', iso: '2026-10-05' },
    { label: 'Voting opens', date: '11 October 2026', iso: '2026-10-11' },
    { label: 'Voting closes', date: '15 November 2026', iso: '2026-11-15' },
    { label: 'VIP ticket sales close', date: '16 November 2026', iso: '2026-11-16' },
    { label: 'Awards night', date: '4 December 2026', iso: '2026-12-04' },
  ],
  groups: ['Artists', 'Influencers', 'Entrepreneurs', 'Employees', 'Hustlers', 'Community leaders'],
  recognition: ['Award trophy', 'Recognition certificate', 'Cash prize / cheque where applicable'],
}

/** The three crops for phones and tablets, and the three for wide screens, of one place photo. */
const placePhoto = (name, widest, rest) => ({
  src: `/images/places/${name}-narrow-960.webp`,
  srcSet: [640, 960, 1440]
    .map(width => `/images/places/${name}-narrow-${width}.webp ${width}w`)
    .join(', '),
  wideSrcSet: [800, 1280, widest]
    .map(width => `/images/places/${name}-${width}.webp ${width}w`)
    .join(', '),
  ...rest,
})
const ccBy3 = { licence: 'CC BY 3.0', licenceUrl: 'https://creativecommons.org/licenses/by/3.0/' }
const ccBySa2 = {
  licence: 'CC BY-SA 2.0',
  licenceUrl: 'https://creativecommons.org/licenses/by-sa/2.0/',
}

/*
 * The homepage photos, in the order they show. They are not ours. They show the place, not our
 * work, so the caption says where each one is and who took it, as its licence asks. Phones get a
 * crop with less sky; wide screens get a wider view.
 * The first one is what people see first, so it is the only one downloaded early.
 * To add one: save the six sizes in public/images/places, list them in
 * IMAGE_SOURCE_MANIFEST.json, and use only a photo whose licence allows changes (cropping is one).
 */
export const heroPhotos = [
  placePhoto('pongolapoort-dam', 1920, {
    alt: 'Green bushveld in front of Pongolapoort Dam, with mountains on the far side of the water',
    place: 'Pongolapoort Dam, near Pongola',
    author: 'Robert Cutts',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Pongolapoort_Dam.jpg',
    ...ccBySa2,
  }),
  placePhoto('pongola-river', 1600, {
    alt: 'The Pongola River curving past bright green banks and dry golden grass, with bushveld behind',
    place: 'The Pongola River',
    author: 'Hendrik van den Berg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Pongola_River_-_panoramio_(1).jpg',
    ...ccBy3,
  }),
  placePhoto('pongola-river-dusk', 1600, {
    alt: 'Antelope grazing on a lawn above the Pongola River at dusk, beside a lit thatched lodge',
    place: 'The Pongola River at dusk',
    author: 'Hendrik van den Berg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Nkwazi_Lake_Lodge_view_over_Pongola_River_-_panoramio.jpg',
    ...ccBy3,
  }),
  placePhoto('pongola-river-boats', 1600, {
    alt: 'Small boats moored on the calm water where the Pongola River meets the dam',
    place: 'Boats on the Pongola River',
    author: 'Hendrik van den Berg',
    sourceUrl:
      'https://commons.wikimedia.org/wiki/File:Harbour_at_Nkwazi_Lake_Lodge_-_panoramio.jpg',
    ...ccBy3,
  }),
  placePhoto('phongolo-valley', 1920, {
    alt: 'The Phongolo River winding between steep green hills, seen from a rocky lookout',
    place: 'Phongolo River valley, Ithala Game Reserve',
    author: 'Bernard Dupont',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Phongolo_River_Valley_(32047155390).jpg',
    ...ccBySa2,
  }),
]

/*
 * Photos used outside the gallery show nobody's face. Keep it that way until the
 * foundation confirms consent (see IMAGE_SOURCE_MANIFEST.json).
 *
 * Cards show photos in landscape frames, so `src` is a landscape file: tall photos
 * get a 4:3 crop with the same view the frame showed before, which saves data.
 * `srcSet` lists smaller copies for small frames. `tall` is the full upright photo,
 * for the one frame that is upright on wide screens (the campaign card).
 */
const photos = {
  road: {
    src: '/images/activities/walk-road-4x3.webp',
    alt: 'Walkers in green Journey to Promise Land shirts, seen from behind, on the side of a highway',
    position: '50% 70%',
    width: 540,
    height: 405,
    tall: { src: '/images/activities/walk-road.webp', width: 540, height: 960 },
  },
  route: {
    src: '/images/activities/walk-route-wide.webp',
    srcSet:
      '/images/activities/walk-route-wide-640.webp 640w, /images/activities/walk-route-wide.webp 928w',
    alt: 'A walker seen from behind on the N2, raising a peace sign beside a Richards Bay and Empangeni road sign',
    position: '50% 42%',
    width: 928,
    height: 696,
  },
  boxing: {
    src: '/images/activities/boxing-gloves.webp',
    srcSet:
      '/images/activities/boxing-gloves-640.webp 640w, /images/activities/boxing-gloves.webp 925w',
    alt: 'Two boxers in the ring, shown from the shoulders down, one in red gloves and one in blue',
    credit: 'Zee_visuals',
    width: 925,
    height: 617,
  },
  awards: {
    src: '/images/activities/awards-handover.webp',
    srcSet:
      '/images/activities/awards-handover-480.webp 480w, /images/activities/awards-handover.webp 760w',
    alt: 'Close-up of two people holding an Umuntu Ubongwa Esaphila trophy and framed certificate',
    width: 760,
    height: 443,
  },
}

export const programmes = [
  {
    id: 'relief',
    theme: 'relief',
    title: 'Help for families in crisis',
    description:
      'When a fire or another emergency hits a household, we bring people together to raise money and offer practical help.',
    photo: photos.road,
    link: { to: '/campaigns', label: 'See the campaign' },
  },
  {
    id: 'youth',
    theme: 'youth',
    title: 'Skills for young people',
    description:
      'We help young people find mentors, training and skills. If you know of an opening that could change things for someone, we want to hear about it.',
    link: { to: '/contact', label: 'Tell us about an opportunity' },
  },
  {
    id: 'education',
    theme: 'education',
    title: 'A college closer to home',
    description:
      'We are asking for a TVET college and skills centres in uPhongolo. More training nearby would give young people a better chance of finding work.',
    link: {
      href: socialLinks.educationPetition,
      label: 'See the petition for a Pongola TVET college',
    },
  },
  {
    id: 'sport',
    theme: 'sport',
    title: 'Boxing and sport',
    description:
      'The Nqobizitha Boxing Tournament keeps young people active and brings the community together around the ring.',
    photo: photos.boxing,
    link: { to: '/activities', label: 'See our events' },
  },
  {
    id: 'recognition',
    theme: 'community',
    title: 'Community awards',
    description:
      'The Umuntu Ubongwa Esaphila Awards thank people for what they do in Pongola, while they are still here to hear it.',
    photo: photos.awards,
    link: { to: '/awards', label: 'See the awards' },
  },
  {
    id: 'mobilisation',
    theme: 'community',
    title: 'Many hands',
    description:
      'Residents, volunteers, donors and sponsors all carry part of this work. When a cause needs more people behind it, we do the asking.',
    photo: photos.route,
    link: { to: '/get-involved', label: 'Find your way to help' },
  },
]

export const campaigns = [
  {
    id: 'journey-to-promise-land',
    title: 'Journey to the Promise Land',
    subtitle: 'A charity walk from Pongola to Durban',
    description:
      'A walk of more than 370 kilometres to raise money for the Mamba and Malinga families, whose homes were destroyed by fire.',
    goal: 300000,
    raised: null,
    route: 'Pongola to Durban',
    distance: '370+ km',
    purpose: 'Rebuilding two family homes',
    status: 'We share news about the campaign on Facebook',
    featured: true,
    image: photos.road.src,
    photo: photos.road,
  },
]

export const activities = [
  {
    id: 'boxing',
    title: 'Nqobizitha Boxing Tournament',
    when: 'Once a year. We share the date on Facebook.',
    location: 'Pongola, KwaZulu-Natal',
    description:
      'Boxing for the whole community, set up to keep young people active and part of something good close to home.',
    photo: photos.boxing,
    link: { href: socialLinks.facebook, label: 'Check Facebook for dates' },
  },
  {
    id: 'recognition-awards',
    title: 'Umuntu Ubongwa Esaphila Awards',
    when: 'Every year. The 2026 awards are the fifth.',
    location: 'Pongola, KwaZulu-Natal',
    description:
      'Artists, teachers, taxi drivers, business people and community builders are thanked for what they do, while they are still here to hear it.',
    photo: photos.awards,
    link: { to: '/awards', label: 'See the awards' },
  },
  {
    id: 'charity-walks',
    title: 'Extreme Charity Walks',
    when: 'When a family or a cause needs it.',
    location: 'KwaZulu-Natal',
    description:
      'Very long walks that raise money and attention for families going through serious hardship.',
    photo: photos.road,
    link: { to: '/campaigns', label: 'Read about the walk to Durban' },
  },
]
