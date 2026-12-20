import {
  ActivityIcon,
  AwardsIcon,
  CampaignsIcon,
  CategoriesIcon,
  EmailSentIcon,
  EventsIcon,
  FoundationIcon,
  OverviewIcon,
  PhotosIcon,
  PlaceIcon,
  ProgrammesIcon,
  SecurityIcon,
  StartAgainIcon,
  StoriesIcon,
  VotingIcon,
} from '../components/ui/icons'
import { formatDate, formatTime } from '../lib/format'
import { canOpenSection } from '../lib/roles'
import { modules } from './adminData'

// Every icon is in the script all visitors download, so the admin shares the website's where it can.
const moduleIcons = {
  events: EventsIcon,
  hiking: PlaceIcon,
  campaigns: CampaignsIcon,
  programmes: ProgrammesIcon,
  gallery: PhotosIcon,
  reflections: StoriesIcon,
  foundation: FoundationIcon,
  categories: CategoriesIcon,
  awards: AwardsIcon,
}

// Every section of the admin: the lists in adminData.js, and a few of its own.
export const sections = {
  overview: { label: 'Overview', icon: OverviewIcon },
  ...Object.fromEntries(
    Object.entries(modules).map(([key, config]) => [
      key,
      { label: config.label, icon: moduleIcons[key], copy: config.description },
    ]),
  ),
  nominations: {
    label: 'Nominations',
    icon: EmailSentIcon,
    copy: 'Open and close nominations, read them and decide on each one.',
    only: 'live',
  },
  elections: {
    label: 'Voting',
    icon: VotingIcon,
    copy: 'Set the voting rules and dates, and see how the count is checked.',
  },
  staff: {
    label: 'Staff accounts',
    icon: SecurityIcon,
    copy: 'Add the people who look after the website, and choose what each one may do.',
    only: 'live',
  },
  activity: {
    label: 'Activity log',
    icon: ActivityIcon,
    copy: 'Everything done in this workspace, newest first.',
  },
  settings: {
    label: 'Your data',
    icon: StartAgainIcon,
    copy: 'Download a copy of your drafts, or start again.',
    only: 'preview',
  },
}

// The menu, in groups. The overview shows the same groups.
const menu = [
  { keys: ['overview'] },
  {
    title: 'The website',
    keys: ['events', 'hiking', 'campaigns', 'programmes', 'gallery', 'reflections', 'foundation'],
  },
  { title: 'The awards', keys: ['nominations', 'categories', 'awards', 'elections'] },
  { title: 'Keeping track', keys: ['staff', 'activity', 'settings'] },
]

const isHere = (key, live) =>
  !sections[key].only || sections[key].only === (live ? 'live' : 'preview')

/** The section an address asks for, or the overview. */
export function sectionAt(pathname, { live }) {
  const asked = pathname.split('/')[2]
  return sections[asked] && isHere(asked, live) ? asked : 'overview'
}

/** Each staff role sees the sections it may open (src/lib/roles.js). The server checks again. */
export const menuFor = (user, { live }) =>
  menu
    .map(group => ({
      ...group,
      keys: group.keys.filter(key => isHere(key, live) && canOpenSection(user, key)),
    }))
    .filter(group => group.keys.length)

export const pathFor = key => (key === 'overview' ? '/admin' : `/admin/${key}`)
export const when = iso => `${formatDate(iso)}, ${formatTime(iso)}`
// Sign-ins and sign-outs belong to no section.
export const sectionLabel = key => sections[key]?.label ?? 'Signing in and out'
