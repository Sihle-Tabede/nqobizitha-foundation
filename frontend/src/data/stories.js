import { activities } from './content'
import { socialLinks } from './site'

// Our own words about the work. Never publish a quote from someone we have helped without consent.
export const reflections = [
  {
    id: 'dignity',
    number: '01',
    category: 'Family relief',
    title: 'Listen first',
    summary:
      'When a family loses a home, the first thing to do is ask what they need and then listen. Their story belongs to them. We share only what they are happy for us to share, and we tell people plainly how they can help.',
    prompt: 'If it were your family, how would you want people to help?',
  },
  {
    id: 'opportunity',
    number: '02',
    category: 'Youth opportunity',
    title: 'Talent needs a way in',
    summary:
      'There is plenty of talent in uPhongolo. What is often missing is a way in: training, sport and mentoring that young people can afford and can get to.',
    prompt: 'What would make it easier to learn a skill close to home?',
  },
  {
    id: 'recognition',
    number: '03',
    category: 'Community recognition',
    title: 'Give people their flowers while they are here',
    summary:
      'Too often the kind words only come at the funeral. The Umuntu Ubongwa Esaphila Awards are there so that people hear them while they can still enjoy them.',
    prompt: 'Who would you thank today, and what for?',
  },
]

export const pastWinners = [
  {
    id: 'gugu-portia',
    name: 'Gugu Portia',
    category: 'Best Businesswoman',
    year: 2024,
    sourceName: 'Zululand Observer, 19 Dec 2024',
    sourceUrl: socialLinks.recognitionArticle,
    evidence:
      'Named in a photo caption in the Zululand Observer. Still to be checked against the official results.',
  },
  {
    id: 'malume-wabashana',
    name: 'Malume Wabashana',
    category: 'Best Social Media Influencer',
    year: 2024,
    sourceName: 'Zululand Observer, 19 Dec 2024',
    sourceUrl: socialLinks.recognitionArticle,
    evidence:
      'Named in a photo caption in the Zululand Observer. Still to be checked against the official results.',
  },
]

/**
 * One album for each kind of event on the photos page. The title and the
 * description come from the events list, so the two pages never disagree.
 * `label` is the short name for links, and `category` is the name the admin
 * uses for the same group.
 */
const album = (id, activityId, category, label, link) => {
  const { title, description } = activities.find(activity => activity.id === activityId)
  return { id, category, label, title, description, link }
}

export const photoAlbums = [
  album('walks', 'charity-walks', 'Campaigns', 'Walks', {
    to: '/campaigns',
    label: 'Read about the walk to Durban',
  }),
  album('boxing', 'boxing', 'Boxing', 'Boxing', { to: '/activities', label: 'See our events' }),
  album('awards', 'recognition-awards', 'Awards', 'Awards', {
    to: '/awards',
    label: 'See the awards',
  }),
  // Filled by photos added in the admin: hikes and everything else.
  {
    id: 'more',
    category: 'Activities',
    label: 'More',
    title: 'More from our events',
    description: 'Hikes and other days out with the community.',
    link: { to: '/activities', label: 'See our events' },
  },
]

/**
 * Photos supplied for this website, described by what can be seen in them.
 * Nobody is named. Dates and events still have to be confirmed by the foundation.
 *
 * `showsFaces: false` means nobody in the photo can be recognised: people are
 * seen from behind, or the photo is a crop that leaves faces out. Those can go
 * up now. Every other photo stays hidden until the foundation has asked everyone
 * in it and adds `consent: true` to it. A photo with no `showsFaces` at all is
 * treated as one with faces.
 *
 * `cropOf` names the photo a crop was cut from. Once that photo can go up, the
 * crop steps aside so the album doesn't show the same moment twice.
 *
 * `thumb` is a smaller 4:3 copy for the photo grid and the homepage strip, cut to
 * the same view the grid showed before. The larger view always uses `photo`, and
 * `width` and `height` describe `photo`.
 */
export const suppliedGalleryItems = [
  {
    id: 'walk-sign',
    category: 'Campaigns',
    title: 'Why we walked',
    description:
      'The sign the walkers carried: 378 kilometres from Pongola to Durban, to rebuild two family homes.',
    photo: '/images/activities/walk-sign.webp',
    thumb: '/images/activities/walk-sign-4x3.webp',
    photoAlt:
      'A sign held up on a dirt road: 378 km walk, Pongola to Durban, goal: rebuild 2 family homes destroyed by fire, please donate. Beside it, people hold a tub of food, a stick of sugar cane and two loaves of bread.',
    width: 860,
    height: 480,
    position: '35% 50%',
    showsFaces: false,
    cropOf: 'walking-team',
  },
  {
    id: 'walk-road',
    category: 'Campaigns',
    title: 'On the road',
    description: 'Walkers in Journey to Promise Land T-shirts, keeping to the side of the highway.',
    photo: '/images/activities/walk-road.webp',
    thumb: '/images/activities/walk-road-4x3.webp',
    photoAlt:
      'Walkers in green Journey to Promise Land shirts, seen from behind, on the side of a highway',
    width: 540,
    height: 960,
    position: '50% 70%',
    showsFaces: false,
  },
  {
    id: 'charity-walk',
    category: 'Campaigns',
    title: 'Above the homesteads',
    description: 'Walkers in single file as the sun goes down.',
    photo: '/images/activities/walk-landscape.webp',
    photoAlt:
      'Five walkers in single file on a hillside path at sunset, with homesteads below them',
    width: 1070,
    height: 1427,
    sourceName: 'our updates on Facebook',
    sourceUrl: socialLinks.facebook,
  },
  {
    id: 'walk-route',
    category: 'Campaigns',
    title: 'On the N2',
    description: 'A walker on the road towards Richards Bay and Empangeni.',
    photo: '/images/activities/walk-route.webp',
    thumb: '/images/activities/walk-route-wide-640.webp',
    photoAlt:
      'A walker seen from behind on the N2, raising a peace sign beside a Richards Bay and Empangeni road sign',
    width: 928,
    height: 1650,
    showsFaces: false,
  },
  {
    id: 'walking-team',
    category: 'Campaigns',
    title: 'The reason for the walk',
    description: 'Walkers with a sign that says how far they are going and why.',
    photo: '/images/activities/walk-team.webp',
    photoAlt:
      'Four walkers holding a sign about a 378 kilometre walk from Pongola to Durban to rebuild two family homes',
    width: 928,
    height: 1650,
  },
  {
    id: 'community-walk',
    category: 'Campaigns',
    title: 'Side by side',
    description: 'Six walkers on a grassy slope.',
    photo: '/images/activities/walk-community.webp',
    photoAlt: 'Six walkers standing in a row on a grassy slope',
    width: 1070,
    height: 1427,
  },
  {
    id: 'walk-group',
    category: 'Campaigns',
    title: 'The walking team',
    description: 'About ten people with signs about the walk from Pongola to Durban.',
    photo: '/images/activities/walk-group.webp',
    photoAlt: 'A group of about ten people outdoors holding signs about the charity walk',
    width: 960,
    height: 540,
  },
  {
    id: 'walk-hills',
    category: 'Campaigns',
    title: 'The view from the path',
    description: 'Hills and homesteads below a walking path, with the sun low in the sky.',
    photo: '/images/activities/walk-hills.webp',
    thumb: '/images/activities/walk-hills-4x3.webp',
    photoAlt: 'Green hills dotted with homesteads under a pale pink sky',
    width: 1070,
    height: 415,
    showsFaces: false,
    cropOf: 'charity-walk',
  },
  {
    id: 'boxing-tournament',
    category: 'Boxing',
    title: 'Close to the ropes',
    description: 'Two boxers in the ring at night, with the crowd standing right up to the ropes.',
    photo: '/images/activities/boxing-ring-action.webp',
    photoAlt: 'A boxer in red shorts throws a punch at a boxer in blue shorts as the crowd watches',
    width: 1070,
    height: 1079,
    sourceName: 'a Daily Sun story about the boxing tournament',
    sourceUrl:
      'https://www.snl24.com/dailysun/celebs/uzalo-stars-cebo-mthembu-and-thembinkosi-thwala-to-box-in-real-life-at-nqobizitha-tournament-in-kzn-20250608/',
  },
  {
    id: 'boxing-gloves',
    category: 'Boxing',
    title: 'Red gloves, blue gloves',
    description: 'A bout under the lights at night.',
    credit: 'Zee_visuals',
    photo: '/images/activities/boxing-gloves.webp',
    thumb: '/images/activities/boxing-gloves-640.webp',
    photoAlt:
      'Two boxers in the ring, shown from the shoulders down, one in red gloves and one in blue',
    width: 925,
    height: 617,
    showsFaces: false,
    cropOf: 'boxing-bout',
  },
  {
    id: 'boxing-bout',
    category: 'Boxing',
    title: 'Red against blue',
    description: 'Two boxers trading punches under the lights.',
    credit: 'Zee_visuals',
    photo: '/images/activities/boxing-bout.webp',
    photoAlt: 'A boxer in red gloves and a boxer in blue gloves trading punches at night',
    width: 1070,
    height: 1605,
  },
  {
    id: 'boxing-hall',
    category: 'Boxing',
    title: 'In the hall',
    description: 'A bout indoors, in a ring under a tin roof.',
    photo: '/images/activities/boxing-hall.webp',
    photoAlt:
      'Two boxers trading punches in a ring inside a hall, shown from the chest down, one in red shorts and one in blue shorts',
    width: 620,
    height: 270,
    position: '40% 50%',
    showsFaces: false,
    cropOf: 'boxing-training',
  },
  {
    id: 'boxing-celebration',
    category: 'Boxing',
    title: 'Lifted up',
    description: 'A celebration in front of the Nqobizitha Boxing Tournament backdrop.',
    photo: '/images/activities/awards-recognition.webp',
    photoAlt: 'Two men lifting a third in front of a Nqobizitha Boxing Tournament backdrop',
    width: 1070,
    height: 1604,
  },
  {
    id: 'boxing-training',
    category: 'Boxing',
    title: 'Boxing in the hall',
    description: 'A bout indoors, with people watching and filming from ringside.',
    photo: '/images/activities/boxing-training.webp',
    photoAlt: 'Two boxers in a ring inside a hall, with spectators filming from ringside',
    width: 1070,
    height: 713,
  },
  {
    id: 'boxing-gathering',
    category: 'Boxing',
    title: 'Tournament T-shirts',
    description: 'Three women in Nqobizitha Boxing Tournament T-shirts.',
    credit: 'DMX PRODUCTION',
    photo: '/images/activities/boxing-gathering.webp',
    photoAlt:
      'Three women in blue Nqobizitha Boxing Tournament T-shirts posing between parked cars at night',
    width: 1066,
    height: 1599,
  },
  {
    id: 'awards-celebration',
    category: 'Awards',
    title: 'With their certificates',
    description: 'Award recipients with their certificates and winner cards.',
    photo: '/images/activities/awards-stage.webp',
    photoAlt:
      'Four award recipients holding winner cards and certificates beside the awards banner',
    width: 1070,
    height: 714,
    sourceName: 'the Zululand Observer story about the awards',
    sourceUrl: socialLinks.recognitionArticle,
  },
  {
    id: 'awards-handover',
    category: 'Awards',
    title: 'The trophy',
    description: 'A trophy and a framed certificate change hands.',
    photo: '/images/activities/awards-handover.webp',
    photoAlt:
      'Close-up of two people holding an Umuntu Ubongwa Esaphila trophy and framed certificate',
    width: 760,
    height: 443,
    showsFaces: false,
    cropOf: 'awards-presentation',
  },
  {
    id: 'awards-presentation',
    category: 'Awards',
    title: 'Handing it over',
    description: 'A trophy and certificate change hands.',
    photo: '/images/activities/awards-presentation.webp',
    photoAlt: 'Two smiling men holding a trophy and a framed certificate beside the awards banner',
    width: 1070,
    height: 1427,
  },
  {
    id: 'awards-handshake',
    category: 'Awards',
    title: 'Congratulations',
    description: 'A handshake over a winner card. We have blurred the winner’s name.',
    credit: 'SOKA SNAP',
    photo: '/images/activities/awards-handshake.webp',
    photoAlt:
      'A handshake above an Umuntu Ubongwa Esaphila Awards winner card for Best Social Media Influencer, next to a framed certificate. The winner’s name is blurred.',
    width: 610,
    height: 650,
    position: '50% 35%',
    showsFaces: false,
    cropOf: 'awards-celebration-photo',
  },
  {
    id: 'awards-ceremony',
    category: 'Awards',
    title: 'Time for a photo',
    description: 'Guests with a trophy and a framed certificate.',
    photo: '/images/activities/awards-ceremony.webp',
    photoAlt: 'Six people posing with a trophy and a framed certificate in front of the banner',
    width: 1070,
    height: 1427,
  },
  {
    id: 'awards-celebration-photo',
    category: 'Awards',
    title: 'A handshake and a winner card',
    description: 'A recipient being congratulated.',
    credit: 'SOKA SNAP',
    photo: '/images/activities/awards-celebration.webp',
    photoAlt: 'A woman in a red dress and a man in a white shirt shake hands over a winner card',
    width: 1070,
    height: 1604,
  },
]

/**
 * Having a photo is not the same as having permission to publish it. A photo
 * can go up when nobody in it can be recognised, or once everyone in it has
 * agreed and the foundation has added `consent: true`.
 */
export const canPublishPhoto = item => item?.showsFaces === false || item?.consent === true

/** The photos that can go up, leaving out a crop once the photo it came from can go up. */
export function publishablePhotos(items) {
  const byId = new Map(items.map(item => [item.id, item]))
  return items.filter(
    item => canPublishPhoto(item) && !(item.cropOf && canPublishPhoto(byId.get(item.cropOf))),
  )
}

/** Photos still waiting for permission, counted per album. Crops are not waiting for anything. */
export function countAwaitingConsent(items) {
  return items.reduce((counts, item) => {
    if (!item.cropOf && !canPublishPhoto(item)) {
      counts[item.category] = (counts[item.category] || 0) + 1
    }
    return counts
  }, {})
}

export const galleryItems = publishablePhotos(suppliedGalleryItems)
export const photosAwaitingConsent = countAwaitingConsent(suppliedGalleryItems)
