/**
 * The admin preview works only in this browser. Its starting entries are copies of what is
 * on the public website, and editing them NEVER changes the website.
 * Do not store personal information, beneficiary records, passwords or credentials here.
 */
import { activities, awards2026, campaigns, hikingClub, programmes } from '../data/content'
import {
  awardCategories2026,
  awardGroups2026,
  nomineeLabelForKind,
} from '@shared/awardCategories2026.js'
import { galleryItems, pastWinners, reflections } from '../data/stories'
import { site, socialLinks } from '../data/site'
import { formatDate } from '../lib/format'

export const ADMIN_STORAGE_KEY = 'nqobizitha.admin.preview.v1'
export const ADMIN_DATA_VERSION = 1

const photoHint = 'Paste the photo’s address. It starts with https:// or /images/.'
// The photo of something and the words for people who can't see it, which go together.
const photoFields = [
  { key: 'image', label: 'Photo (optional)', type: 'photo', hint: photoHint },
  {
    key: 'imageAlt',
    label: 'Describe the photo',
    hint: 'Needed when there is a photo, for people who can’t see it. Say what it shows.',
    type: 'textarea',
    maxLength: 300,
    requiredWith: 'image',
  },
]
const categoryGroups = awardGroups2026.filter(group => group !== 'All categories')
// How the Our work page files each programme, and what the admin calls it.
const themes = {
  relief: 'Families',
  youth: 'Youth',
  education: 'Education',
  sport: 'Sport',
  community: 'Community',
}
const themeNames = Object.values(themes)
const nomineeKinds = ['person', 'business', 'organisation', 'event', 'brand'].map(
  nomineeLabelForKind,
)

/*
 * One entry per section of the workspace that keeps a list. `fields` decides both the form
 * and what is kept in storage, so keep the keys stable. Labels and hints are what people
 * see; `noun` names one item in the activity log ("Added an event"). `summary` gives the
 * short details under each item's name in the list.
 *
 * Field types: text, textarea, select, year, date, email, phone, photo (an image address)
 * and link (another website). Photo and link addresses are checked, because the workspace
 * shows them.
 */
export const modules = {
  events: {
    label: 'Events',
    singular: 'event',
    noun: 'an event',
    addLabel: 'Add an event',
    listTitle: 'All events',
    description: 'Draft changes to the events page: what’s on, when and where.',
    none: { title: 'No events yet', copy: 'Add one to start a draft.' },
    fields: [
      { key: 'title', label: 'Event name', type: 'text', required: true, maxLength: 110 },
      {
        key: 'when',
        label: 'When is it?',
        type: 'text',
        required: true,
        maxLength: 140,
        hint: 'As the events page should say it. For example: Once a year. We share the date on Facebook.',
      },
      {
        key: 'date',
        label: 'Date (optional)',
        type: 'date',
        hint: 'Once the day is set, add it here too, so the event shows under Coming up.',
      },
      { key: 'location', label: 'Where?', type: 'text', required: true, maxLength: 140 },
      {
        key: 'description',
        label: 'What happens?',
        type: 'textarea',
        required: true,
        maxLength: 1200,
      },
      ...photoFields,
    ],
    empty: {
      title: '',
      when: '',
      date: '',
      location: '',
      description: '',
      image: '',
      imageAlt: '',
    },
    summary: item => [item.date ? formatDate(item.date) : item.when, item.location],
  },
  hiking: {
    label: 'Hiking club',
    singular: 'next hike',
    noun: 'the next hike',
    listTitle: 'The next hike',
    description: 'Say when and where the hiking club goes next.',
    none: { title: 'No hike yet', copy: 'Go to Your data and start again from the website text.' },
    fields: [
      { key: 'date', label: 'Date', type: 'date', required: true },
      {
        key: 'time',
        label: 'What time does it start?',
        type: 'text',
        required: true,
        maxLength: 40,
        hint: 'For example: 5:00 am.',
      },
      {
        key: 'place',
        label: 'Where do people meet?',
        type: 'text',
        required: true,
        maxLength: 140,
      },
    ],
    empty: { date: '', time: '', place: '' },
    note: 'The events page shows this as the next hike until the day has passed. After that it says the next one is coming soon.',
    summary: item => [item.date && formatDate(item.date), item.time],
  },
  campaigns: {
    label: 'Campaigns',
    singular: 'campaign',
    noun: 'a campaign',
    addLabel: 'Add a campaign',
    listTitle: 'All campaigns',
    description: 'Draft changes to the campaign pages.',
    none: { title: 'No campaigns yet', copy: 'Add one to start a draft.' },
    fields: [
      { key: 'title', label: 'Campaign name', type: 'text', required: true, maxLength: 110 },
      {
        key: 'description',
        label: 'What is it about?',
        type: 'textarea',
        required: true,
        maxLength: 1400,
      },
      {
        key: 'phase',
        label: 'Where is it at?',
        type: 'select',
        options: ['Planning', 'Upcoming', 'In progress', 'Completed'],
      },
      { key: 'purpose', label: 'Who or what is it for? (optional)', type: 'text', maxLength: 140 },
      {
        key: 'goal',
        label: 'Goal in rand (optional)',
        type: 'number',
        hint: 'Numbers only, like 300000. Leave it empty until it has been agreed.',
      },
      { key: 'route', label: 'Route (optional)', type: 'text', maxLength: 140 },
      { key: 'distance', label: 'Distance (optional)', type: 'text', maxLength: 40 },
      ...photoFields,
    ],
    empty: {
      title: '',
      description: '',
      phase: 'Planning',
      purpose: '',
      goal: '',
      route: '',
      distance: '',
      image: '',
      imageAlt: '',
    },
    summary: item => [item.phase],
  },
  programmes: {
    label: 'Our work',
    singular: 'programme',
    noun: 'a programme',
    addLabel: 'Add a programme',
    listTitle: 'All programmes',
    description: 'Draft changes to the Our work page: each kind of help we give.',
    none: { title: 'Nothing here yet', copy: 'Add a programme to start a draft.' },
    fields: [
      { key: 'title', label: 'Name', type: 'text', required: true, maxLength: 110 },
      { key: 'theme', label: 'Theme', type: 'select', options: themeNames },
      {
        key: 'description',
        label: 'What do we do, and for whom?',
        type: 'textarea',
        required: true,
        maxLength: 1200,
      },
      ...photoFields,
    ],
    empty: { title: '', theme: themeNames[0], description: '', image: '', imageAlt: '' },
    summary: item => [item.theme],
  },
  gallery: {
    label: 'Photos',
    singular: 'photo',
    noun: 'a photo',
    addLabel: 'Add a photo',
    listTitle: 'All photos',
    description: 'Get photos and their descriptions ready for the photos page.',
    none: {
      title: 'No photos on the website yet',
      copy: 'Photos go up once the people in them have agreed. You can still add one here as a draft.',
    },
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true, maxLength: 110 },
      {
        key: 'category',
        label: 'Category',
        type: 'select',
        options: ['Campaigns', 'Boxing', 'Awards', 'Activities'],
      },
      { key: 'image', label: 'Photo', type: 'photo', required: true, hint: photoHint },
      {
        key: 'alt',
        label: 'Describe the photo',
        hint: 'For people who can’t see it. Say what it shows in a sentence or two.',
        type: 'textarea',
        required: true,
        maxLength: 300,
      },
      {
        key: 'description',
        label: 'A line about it (optional)',
        type: 'textarea',
        maxLength: 1200,
      },
      {
        key: 'imageCredit',
        label: 'Who took it? (optional)',
        hint: 'Their name shows beside the photo. Make sure we may use it.',
        type: 'text',
        maxLength: 180,
      },
    ],
    empty: {
      title: '',
      category: 'Campaigns',
      image: '',
      alt: '',
      description: '',
      imageCredit: '',
    },
    note: 'Only add a photo once everyone in it has agreed, and never a child without a parent’s or guardian’s permission. You paste an address here; nothing is uploaded.',
    summary: item => [item.category],
  },
  reflections: {
    label: 'Why we do this',
    singular: 'piece',
    noun: 'a piece',
    addLabel: 'Add a piece',
    listTitle: 'All pieces',
    description: 'Draft short pieces, in our own words, about why we do this work.',
    none: { title: 'Nothing written yet', copy: 'Add a piece to start.' },
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true, maxLength: 140 },
      { key: 'category', label: 'Theme', type: 'text', required: true, maxLength: 100 },
      {
        key: 'description',
        label: 'What do we want to say?',
        type: 'textarea',
        required: true,
        maxLength: 1800,
      },
      {
        key: 'prompt',
        label: 'A question to end with (optional)',
        type: 'text',
        maxLength: 200,
      },
    ],
    empty: { title: '', category: '', description: '', prompt: '' },
    note: 'Write in the foundation’s own words, and never present them as quotes from people we have helped. A real quote needs that person’s permission.',
    summary: item => [item.category],
  },
  foundation: {
    label: 'About the foundation',
    singular: 'foundation details',
    noun: 'the foundation details',
    listTitle: 'Foundation details',
    description: 'Draft changes to the About, Contact and How we are run pages.',
    none: {
      title: 'No foundation details',
      copy: 'Go to Your data and start again from the website text.',
    },
    fields: [
      // The name is part of the logo, and every page links to the same social media, so those
      // three are changed in the website's code (preview: true keeps them out of the real admin).
      { key: 'title', label: 'Name', type: 'text', required: true, maxLength: 140, preview: true },
      { key: 'tagline', label: 'Slogan (optional)', type: 'text', maxLength: 140 },
      {
        key: 'description',
        label: 'About us',
        type: 'textarea',
        required: true,
        maxLength: 1600,
      },
      { key: 'mission', label: 'Mission (optional)', type: 'textarea', maxLength: 900 },
      { key: 'vision', label: 'Vision (optional)', type: 'textarea', maxLength: 900 },
      {
        key: 'email',
        label: 'Public email address (optional)',
        type: 'email',
        maxLength: 120,
        hint: 'The foundation’s own address, never a personal one.',
      },
      {
        key: 'phone',
        label: 'Public phone number (optional)',
        type: 'phone',
        maxLength: 20,
        hint: 'The foundation’s own number, never a personal one.',
      },
      { key: 'facebook', label: 'Facebook page (optional)', type: 'link', preview: true },
      { key: 'instagram', label: 'Instagram page (optional)', type: 'link', preview: true },
      {
        key: 'npoNumber',
        label: 'NPO number (optional)',
        type: 'text',
        maxLength: 40,
        hint: 'Copy it exactly from the registration certificate.',
      },
      {
        key: 'pboNumber',
        label: 'PBO number (optional)',
        type: 'text',
        maxLength: 40,
        hint: 'Copy it exactly from the approval letter.',
      },
    ],
    empty: {
      title: '',
      tagline: '',
      description: '',
      mission: '',
      vision: '',
      email: '',
      phone: '',
      facebook: '',
      instagram: '',
      npoNumber: '',
      pboNumber: '',
    },
    note: 'Only add numbers and addresses the foundation has confirmed.',
    summary: () => [],
  },
  categories: {
    label: 'Award categories',
    singular: 'category',
    noun: 'a category',
    addLabel: 'Add a category',
    listTitle: `Categories for ${awards2026.year}`,
    description: 'Draft changes to the award categories, and who can be nominated in each.',
    none: { title: 'No categories yet', copy: 'Add one to start a draft.' },
    fields: [
      { key: 'title', label: 'Category name', type: 'text', required: true, maxLength: 120 },
      { key: 'group', label: 'Group', type: 'select', options: categoryGroups },
      { key: 'kind', label: 'Who can be nominated?', type: 'select', options: nomineeKinds },
      {
        key: 'requirements',
        label: 'Rules for nominees',
        type: 'textarea',
        required: true,
        maxLength: 2400,
        hint: 'One rule on each line.',
      },
    ],
    empty: { title: '', group: categoryGroups[0], kind: nomineeKinds[0], requirements: '' },
    note: 'The rules for each category are still a draft for the organisers to approve.',
    summary: item => [item.group, item.kind],
  },
  awards: {
    label: 'Past winners',
    singular: 'winner',
    noun: 'a winner',
    addLabel: 'Add a winner',
    listTitle: 'Past winners',
    description: 'Keep the list of past winners, with somewhere to check each one.',
    none: { title: 'No winners listed yet', copy: 'Add a winner to start the list.' },
    fields: [
      { key: 'title', label: 'Winner’s name', type: 'text', required: true, maxLength: 140 },
      { key: 'category', label: 'Award category', type: 'text', required: true, maxLength: 100 },
      { key: 'year', label: 'Year', type: 'year', required: true },
      {
        key: 'sourceUrl',
        label: 'Where can this be checked? (optional)',
        hint: 'A link to a news story or an official post. It starts with https://.',
        type: 'link',
        maxLength: 500,
      },
      {
        key: 'description',
        label: 'Notes for staff (optional)',
        hint: 'These never show on the website.',
        type: 'textarea',
        maxLength: 1200,
      },
    ],
    empty: {
      title: '',
      category: '',
      year: String(new Date().getFullYear()),
      sourceUrl: '',
      description: '',
    },
    note: 'Check each name against the organisers’ records first.',
    summary: item => [item.category, item.year],
  },
}

/** What people see for each stage. Stored values stay 'Reference' and 'Draft'. */
export const stageLabels = { Reference: 'On the website', Draft: 'Draft' }

const reference = (id, data) => ({ ...data, id, stage: 'Reference', updatedAt: null })

export const initialContent = {
  events: activities.map(item =>
    reference(item.id, {
      title: item.title,
      when: item.when,
      date: '',
      location: item.location,
      description: item.description,
      image: item.photo?.src || '',
      imageAlt: item.photo?.alt || '',
    }),
  ),
  hiking: [reference('next-hike', { ...hikingClub.hike })],
  campaigns: campaigns.map(item =>
    reference(item.id, {
      title: item.title,
      description: item.description,
      phase: 'In progress',
      purpose: item.purpose,
      goal: String(item.goal ?? ''),
      route: item.route,
      distance: item.distance,
      image: item.image,
      imageAlt: item.photo?.alt || '',
    }),
  ),
  programmes: programmes.map(item =>
    reference(item.id, {
      title: item.title,
      theme: themes[item.theme],
      description: item.description,
      image: item.photo?.src || '',
      imageAlt: item.photo?.alt || '',
    }),
  ),
  gallery: galleryItems.map(item =>
    reference(item.id, {
      title: item.title,
      category: item.category,
      image: item.photo,
      alt: item.photoAlt,
      description: item.description,
      imageCredit: item.credit || '',
    }),
  ),
  reflections: reflections.map(item =>
    reference(item.id, {
      title: item.title,
      category: item.category,
      description: item.summary,
      prompt: item.prompt,
    }),
  ),
  // The website has no mission, vision, email, phone or registration numbers yet, so those
  // start empty for the foundation to fill in. Nothing here is made up.
  foundation: [
    reference('foundation-profile', {
      title: site.name,
      tagline: 'One Bread Can Feed a Community.',
      description: site.about,
      mission: '',
      vision: '',
      email: site.contact.email ?? '',
      phone: site.contact.phone ?? '',
      facebook: socialLinks.facebook,
      instagram: socialLinks.instagram,
      npoNumber: site.registration.npoNumber ?? '',
      pboNumber: site.registration.pboNumber ?? '',
    }),
  ],
  categories: awardCategories2026.map(item =>
    reference(`category-${item.number}`, {
      title: `${item.number}. ${item.title}`,
      group: item.group,
      kind: nomineeLabelForKind(item.kind),
      requirements: item.requirements.join('\n'),
    }),
  ),
  awards: pastWinners.map(item =>
    reference(item.id, {
      title: item.name,
      category: item.category,
      year: String(item.year),
      description: item.evidence,
      sourceUrl: item.sourceUrl,
    }),
  ),
}

export const currentWebsiteHighlights = [
  { label: 'Changes you make here', value: 'Stay in this browser' },
  { label: 'The public website', value: 'Not changed' },
  { label: 'Awards on the website', value: awards2026.edition },
]

export function getDisplayLabel(item, moduleId) {
  if (moduleId === 'awards') return item.title
  return item.title || item.place || modules[moduleId]?.label || 'Untitled draft'
}

/** Accept only https and site-relative image URLs; prohibit data and script URLs. */
export function isSafeMediaUrl(value) {
  if (!value) return true
  if (/^\/(?!\/)[a-z0-9/_\-.%]+$/i.test(value)) return true
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password
  } catch {
    return false
  }
}

export function isSafeEvidenceUrl(value) {
  if (!value) return true
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password
  } catch {
    return false
  }
}

const patterns = {
  number: /^[1-9]\d{0,8}$/,
  year: /^(19|20)\d{2}$/,
  date: /^\d{4}-\d{2}-\d{2}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^\+?[\d\s()-]{7,20}$/,
}

export const typeProblems = {
  number: 'Enter a whole number, like 300000.',
  year: 'Enter a year, like 2024.',
  date: 'Enter the date, or leave it empty.',
  email: 'Enter an email address, like info@example.org.',
  phone: 'Enter a phone number using only numbers, spaces and a +.',
  photo: 'The address needs to start with https:// or /images/.',
  link: 'The link needs to start with https://.',
}

// Whether a filled-in value is the right kind of thing for its field.
function fitsField(field, value) {
  if (field.type === 'photo') return isSafeMediaUrl(value)
  if (field.type === 'link') return isSafeEvidenceUrl(value)
  return patterns[field.type]?.test(value) ?? true
}

/** What needs fixing before a draft can be saved, by field key. Empty when nothing does. */
export function findProblems(values, moduleId) {
  const problems = {}
  for (const field of modules[moduleId].fields) {
    const value = String(values[field.key] ?? '').trim()
    if (!value) {
      if (field.required || (field.requiredWith && values[field.requiredWith]))
        problems[field.key] = 'Please fill this in.'
    } else if (!fitsField(field, value)) {
      problems[field.key] = typeProblems[field.type]
    }
  }
  return problems
}

// A stored value, trusted only as far as its field allows.
function cleanValue(field, value) {
  if (typeof value !== 'string') return ''
  const text = value.slice(0, field.maxLength || 2048)
  if (!text) return ''
  if (field.type === 'select') return field.options.includes(text) ? text : field.options[0]
  return fitsField(field, text) ? text : ''
}

export function cleanLocalContent(value) {
  if (!value || typeof value !== 'object' || value.version !== ADMIN_DATA_VERSION) return null
  if (!value.content || typeof value.content !== 'object') return null
  const result = {}
  for (const [name, config] of Object.entries(modules)) {
    const records = value.content[name]
    // A section added after these drafts were saved starts from the website text.
    if (records === undefined) {
      result[name] = initialContent[name]
      continue
    }
    if (!Array.isArray(records) || records.length > 100) return null
    result[name] = records.flatMap(record => {
      if (!record || typeof record !== 'object' || typeof record.id !== 'string') return []
      const parsedUpdatedAt =
        typeof record.updatedAt === 'string' ? Date.parse(record.updatedAt) : Number.NaN
      const item = {
        id: record.id.slice(0, 100),
        stage: record.stage === 'Reference' ? 'Reference' : 'Draft',
        updatedAt: Number.isNaN(parsedUpdatedAt) ? null : record.updatedAt.slice(0, 40),
      }
      for (const field of config.fields) item[field.key] = cleanValue(field, record[field.key])
      return [item]
    })
  }
  return result
}

// Today's date where the foundation is, as YYYY-MM-DD.
const todayInPongola = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Johannesburg' }).format(new Date())

/**
 * What has a date from today on, soonest first: events in the workspace that have one,
 * and the awards dates published on the website.
 */
export function comingUp(content, today = todayInPongola()) {
  const events = content.events
    .filter(item => item.date)
    .map(item => ({ id: item.id, date: item.date, title: item.title, where: 'Events' }))
  const awardDates = awards2026.milestones.map(item => ({
    id: item.iso,
    date: item.iso,
    title: item.label,
    where: awards2026.title,
  }))
  return [...events, ...awardDates]
    .filter(item => item.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
}
