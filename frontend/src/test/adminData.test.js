import { describe, expect, it } from 'vitest'
import {
  cleanLocalContent,
  comingUp,
  findProblems,
  initialContent,
  isSafeEvidenceUrl,
  isSafeMediaUrl,
} from '../admin/adminData'
import { contentRules, checkRecord, cleanRecord } from '@shared/contentRules.js'
import { modules } from '../admin/adminData'
import { awards2026 } from '../data/content'

describe('admin URL validation', () => {
  it('accepts HTTPS and safe relative media URLs', () => {
    expect(isSafeMediaUrl('https://example.org/photo.jpg')).toBe(true)
    expect(isSafeMediaUrl('/images/activities/boxing.webp')).toBe(true)
  })

  it('rejects unsafe or credential-bearing URLs', () => {
    expect(isSafeMediaUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeMediaUrl('data:text/html,bad')).toBe(false)
    expect(isSafeMediaUrl('//example.org/photo.jpg')).toBe(false)
    expect(isSafeMediaUrl('https://user@example.org/photo.jpg')).toBe(false)
  })

  it('accepts only HTTPS evidence URLs', () => {
    expect(isSafeEvidenceUrl('https://example.org/report')).toBe(true)
    expect(isSafeEvidenceUrl('http://example.org/report')).toBe(false)
  })
})

describe('browser workspace validation', () => {
  it('rejects an unsupported stored shape', () => {
    expect(cleanLocalContent({ version: 999, content: {} })).toBeNull()
  })

  it('rejects a workspace containing too many records', () => {
    expect(
      cleanLocalContent({
        version: 1,
        content: {
          campaigns: Array.from({ length: 101 }, (_, index) => ({ id: String(index) })),
        },
      }),
    ).toBeNull()
  })

  it('loads the website text back exactly as it was saved', () => {
    expect(cleanLocalContent({ version: 1, content: initialContent })).toEqual(initialContent)
  })

  it('still opens drafts saved before events, our work and the categories were added', () => {
    const draft = {
      id: 'draft-1',
      stage: 'Draft',
      updatedAt: '2026-12-01T08:00:00.000Z',
      title: 'Winter blankets',
      description: 'Blankets for older people before winter.',
      phase: 'Planning',
      image: '',
    }
    const loaded = cleanLocalContent({
      version: 1,
      content: {
        campaigns: [draft],
        gallery: initialContent.gallery,
        reflections: initialContent.reflections,
        foundation: initialContent.foundation,
        awards: initialContent.awards,
      },
    })
    // Questions added since then start empty.
    expect(loaded.campaigns).toEqual([
      { ...draft, purpose: '', goal: '', route: '', distance: '', imageAlt: '' },
    ])
    expect(loaded.events).toEqual(initialContent.events)
    expect(loaded.programmes).toEqual(initialContent.programmes)
    expect(loaded.categories).toEqual(initialContent.categories)
  })
})

describe('checking a draft before it is saved', () => {
  it('asks for everything an event needs', () => {
    expect(findProblems({}, 'events')).toEqual({
      title: 'Please fill this in.',
      when: 'Please fill this in.',
      location: 'Please fill this in.',
      description: 'Please fill this in.',
    })
  })

  it('says what is wrong with a date, an email address, a phone number or a link', () => {
    expect(findProblems({ date: '16/12/2026' }, 'events').date).toBe(
      'Enter the date, or leave it empty.',
    )
    const foundation = {
      ...initialContent.foundation[0],
      email: 'info@',
      phone: 'call us',
      facebook: 'http://example.org/page',
    }
    expect(findProblems(foundation, 'foundation')).toEqual({
      email: 'Enter an email address, like info@example.org.',
      phone: 'Enter a phone number using only numbers, spaces and a +.',
      facebook: 'The link needs to start with https://.',
    })
  })

  it('accepts the website text as it is', () => {
    for (const [moduleId, records] of Object.entries(initialContent)) {
      for (const record of records) expect(findProblems(record, moduleId)).toEqual({})
    }
  })
})

describe('the rules the admin and the API share', () => {
  // The editor's fields, as the API's rules describe them.
  const asRule = ({ type, required, requiredWith, maxLength, options }) => ({
    type: type === 'textarea' ? 'text' : type,
    ...(required && { required }),
    ...(requiredWith && { requiredWith }),
    ...(type !== 'photo' && type !== 'year' && maxLength && { maxLength }),
    ...(options && { options }),
  })

  it.each(Object.keys(contentRules))('asks the same questions about %s', moduleId => {
    const fields = modules[moduleId].fields.filter(field => !field.preview)
    const expected = Object.fromEntries(
      Object.entries(contentRules[moduleId]).map(([key, rule]) => [key, asRule(rule)]),
    )
    expect(Object.fromEntries(fields.map(field => [field.key, asRule(field)]))).toEqual(expected)
  })

  it('lets every built-in text be published as it is', () => {
    for (const moduleId of Object.keys(contentRules)) {
      for (const record of initialContent[moduleId]) {
        expect(checkRecord(moduleId, cleanRecord(moduleId, record))).toEqual({})
      }
    }
  })
})

describe('what is coming up', () => {
  const event = initialContent.events[0]

  it('lists events with a date from today on, soonest first', () => {
    const content = {
      events: [
        { ...event, id: 'gone', title: 'Already happened', date: '2098-06-01' },
        { ...event, id: 'later', title: 'Later', date: '2099-03-01' },
        { ...event, id: 'today', title: 'Today', date: '2099-01-01' },
        { ...event, id: 'undated', title: 'No date yet', date: '' },
      ],
    }
    expect(comingUp(content, '2099-01-01').map(item => item.title)).toEqual(['Today', 'Later'])
  })

  it('includes the awards dates that are still to come', () => {
    const today = awards2026.milestones[0].iso
    const dates = comingUp({ events: [] }, today).map(item => item.date)
    expect(dates).toEqual(
      awards2026.milestones
        .map(milestone => milestone.iso)
        .filter(date => date >= today)
        .sort(),
    )
  })
})
