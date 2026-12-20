/*
 * What staff can publish on the website, and the rules for each answer. The API (backend/)
 * checks every draft with these; the admin (frontend/src/admin/adminData.js) has the same fields
 * with their labels, and a test keeps the two the same.
 *
 * `private: true` is for staff only: the API never sends it to the public website.
 */
const text = (maxLength, rest) => ({ type: 'text', maxLength, ...rest })
const required = { required: true }
const photo = {
  image: { type: 'photo', maxLength: 200 },
  // Photos on the website always have a description, for people who can't see them.
  imageAlt: text(300, { requiredWith: 'image' }),
}

export const contentRules = Object.freeze({
  events: {
    title: text(110, required),
    when: text(140, required),
    date: { type: 'date' },
    location: text(140, required),
    description: text(1200, required),
    ...photo,
  },
  hiking: {
    date: { type: 'date', required: true },
    time: text(40, required),
    place: text(140, required),
  },
  campaigns: {
    title: text(110, required),
    description: text(1400, required),
    phase: { type: 'select', options: ['Planning', 'Upcoming', 'In progress', 'Completed'] },
    purpose: text(140),
    goal: { type: 'number' },
    route: text(140),
    distance: text(40),
    ...photo,
  },
  programmes: {
    title: text(110, required),
    theme: { type: 'select', options: ['Families', 'Youth', 'Education', 'Sport', 'Community'] },
    description: text(1200, required),
    ...photo,
  },
  gallery: {
    title: text(110, required),
    category: { type: 'select', options: ['Campaigns', 'Boxing', 'Awards', 'Activities'] },
    image: { ...photo.image, required: true },
    alt: text(300, required),
    description: text(1200),
    imageCredit: text(180),
  },
  reflections: {
    title: text(140, required),
    category: text(100, required),
    description: text(1800, required),
    prompt: text(200),
  },
  foundation: {
    tagline: text(140),
    description: text(1600, required),
    mission: text(900),
    vision: text(900),
    email: { type: 'email', maxLength: 120 },
    phone: { type: 'phone', maxLength: 20 },
    npoNumber: text(40),
    pboNumber: text(40),
  },
  awards: {
    title: text(140, required),
    category: text(100, required),
    year: { type: 'year', required: true },
    sourceUrl: { type: 'link', maxLength: 500 },
    description: text(1200, { private: true }),
  },
})

export const CONTENT_MODULES = Object.freeze(Object.keys(contentRules))

/** Sections that are one record, which can be changed but never added to or taken down. */
export const SINGLE_RECORDS = Object.freeze({
  foundation: 'foundation-profile',
  hiking: 'next-hike',
})

/** Where uploaded photos are served from, followed by the photo's id. */
export const MEDIA_PATH = '/api/v1/media/'
export const MAX_PHOTO_BYTES = 200 * 1024

const patterns = {
  year: /^(19|20)\d{2}$/,
  number: /^[1-9]\d{0,8}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^\+?[\d\s()-]{7,20}$/,
  // Only the website's own photos and uploaded ones: browsers are told to block any other.
  photo: /^(\/images\/[\w./-]+|\/api\/v1\/media\/[\w-]+)$/,
}

function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const day = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(value)
}

function isLink(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch {
    return false
  }
}

function fits(rule, value) {
  if (rule.type === 'date') return isDate(value)
  if (rule.type === 'link') return isLink(value)
  if (rule.type === 'select') return rule.options.includes(value)
  if (rule.type === 'photo') return patterns.photo.test(value) && !value.includes('..')
  return patterns[rule.type]?.test(value) ?? true
}

/** The record with only the fields this section has, as trimmed text. */
export function cleanRecord(moduleId, values) {
  return Object.fromEntries(
    Object.entries(contentRules[moduleId]).map(([key, rule]) => {
      const value = values?.[key]
      const given = typeof value === 'string' ? value.trim() : ''
      return [key, given || (rule.type === 'select' ? rule.options[0] : '')]
    }),
  )
}

/** A code for each field that needs fixing: missing, too_long or invalid. */
export function checkRecord(moduleId, record) {
  const problems = {}
  for (const [key, rule] of Object.entries(contentRules[moduleId])) {
    const value = record[key]
    if (!value) {
      if (rule.required || (rule.requiredWith && record[rule.requiredWith]))
        problems[key] = 'missing'
    } else if (rule.maxLength && value.length > rule.maxLength) problems[key] = 'too_long'
    else if (!fits(rule, value)) problems[key] = 'invalid'
  }
  return problems
}

/** What the public website may see of a record. */
export function publicRecord(moduleId, record) {
  return Object.fromEntries(
    Object.entries(contentRules[moduleId])
      .filter(([, rule]) => !rule.private)
      .map(([key]) => [key, record[key] ?? '']),
  )
}
