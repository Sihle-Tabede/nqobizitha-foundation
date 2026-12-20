/*
 * What staff have published through the admin (docs/api-contract.md, section 6), laid over the
 * text built into the website (src/data/). The built-in text shows first and stays if the API
 * can't be reached, so the website never depends on it. Builds without the API never ask.
 */
import { useMemo, useSyncExternalStore } from 'react'
import { activities, campaigns, hikingClub, programmes } from '../data/content'
import { galleryItems, pastWinners, reflections } from '../data/stories'

let sections = {}
const listeners = new Set()
const subscribe = listener => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Asks the API what is published. The admin calls it again after it publishes something. */
export async function loadPublished() {
  if (!import.meta.env.VITE_API_BASE_URL) return
  try {
    const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/content`)
    if (!response.ok) return
    sections = (await response.json()).modules ?? {}
    listeners.forEach(listener => listener())
  } catch {
    // The built-in text stays.
  }
}

const useSection = name => useSyncExternalStore(subscribe, () => sections[name])

/** The built-in items with the published changes: changed, added or taken down. */
function useItems(name, builtIn, toItem) {
  const section = useSection(name)
  return useMemo(() => {
    if (!section) return builtIn
    const changed = new Map(section.items.map(item => [item.id, item]))
    const known = new Set(builtIn.map(item => item.id))
    return [
      ...builtIn
        .filter(item => !section.hidden.includes(item.id))
        .map(item =>
          changed.has(item.id)
            ? { ...item, ...toItem(changed.get(item.id), item), changed: true }
            : item,
        ),
      ...section.items
        .filter(item => !known.has(item.id))
        .map(item => ({ id: item.id, ...toItem(item), changed: true })),
    ]
  }, [section, builtIn, toItem])
}

// A built-in photo keeps its smaller copies; an uploaded one has only itself.
const photoOf = ({ image, imageAlt }, was) =>
  image ? { ...(was?.src === image ? was : null), src: image, alt: imageAlt } : undefined

const askUs = { to: '/contact', label: 'Ask us about it' }

const toEvent = (item, was) => ({
  title: item.title,
  when: item.when,
  location: item.location,
  description: item.description,
  photo: photoOf(item, was?.photo),
  link: was?.link ?? askUs,
})
const toCampaign = (item, was) => ({
  title: item.title,
  description: item.description,
  phase: item.phase,
  purpose: item.purpose,
  goal: item.goal ? Number(item.goal) : null,
  route: item.route,
  distance: item.distance,
  photo: photoOf(item, was?.photo),
})
const toProgramme = (item, was) => ({
  title: item.title,
  theme: themeValues[item.theme],
  description: item.description,
  photo: photoOf(item, was?.photo),
  link: was?.link ?? askUs,
})
const toPhoto = (item, was) => ({
  title: item.title,
  category: item.category,
  description: item.description,
  photo: item.image,
  thumb: was?.photo === item.image ? was.thumb : undefined,
  photoAlt: item.alt,
  credit: item.imageCredit.replace(/^photo:\s*/i, ''),
})
const toReflection = item => ({
  title: item.title,
  category: item.category,
  summary: item.description,
  prompt: item.prompt,
})
const toWinner = item => ({
  name: item.title,
  category: item.category,
  year: item.year,
  sourceUrl: item.sourceUrl,
})

// The themes the admin offers, and how the Our work page files them.
const themeValues = {
  Families: 'relief',
  Youth: 'youth',
  Education: 'education',
  Sport: 'sport',
  Community: 'community',
}

export const useEvents = () => useItems('events', activities, toEvent)
export const useCampaigns = () => useItems('campaigns', campaigns, toCampaign)
export const useProgrammes = () => useItems('programmes', programmes, toProgramme)
export const useGalleryItems = () => useItems('gallery', galleryItems, toPhoto)
export const useReflections = () => useItems('reflections', reflections, toReflection)
export const usePastWinners = () => useItems('awards', pastWinners, toWinner)

/** The hike the club shows: the one published last, or the one built in. */
export const useHike = () => useSection('hiking')?.items[0] ?? hikingClub.hike

const nothingYet = Object.freeze({})
/** The foundation's details, as far as any are published (all optional). */
export const useFoundation = () => useSection('foundation')?.items[0] ?? nothingYet
