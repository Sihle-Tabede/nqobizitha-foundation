import fs from 'node:fs'
import path from 'node:path'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import manifest from '../../IMAGE_SOURCE_MANIFEST.json'
import { AuthProvider } from '../context/Auth'
import { PreferencesProvider } from '../context/Preferences'
import { activities, campaigns, heroPhotos } from '../data/content'
import {
  canPublishPhoto,
  countAwaitingConsent,
  galleryItems,
  photoAlbums,
  publishablePhotos,
  suppliedGalleryItems,
} from '../data/stories'
import Gallery from '../pages/Gallery'
import Home from '../pages/Home'

// jsdom has <dialog> but not showModal() or close(), so stand in for them.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
})

afterEach(() => localStorage.clear())

function renderPage(page, route) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <PreferencesProvider>
        <AuthProvider>{page}</AuthProvider>
      </PreferencesProvider>
    </MemoryRouter>,
  )
}

// Links to other websites end with a hidden "(opens in a new tab)", as everywhere else on the site.
const newTabName = text => name =>
  name.replace(/\s+/g, ' ') === `${text} (opens in a new tab)` ||
  name === `${text}(opens in a new tab)`
const srcSetFiles = srcSet => srcSet.split(',').map(entry => entry.trim().split(' ')[0])
const albumPhotos = category => galleryItems.filter(item => item.category === category)

describe('which photos can go up', () => {
  it('needs nobody to be recognisable, or everyone in the photo to have agreed', () => {
    expect(canPublishPhoto({ showsFaces: false })).toBe(true)
    expect(canPublishPhoto({ showsFaces: true, consent: true })).toBe(true)
    expect(canPublishPhoto({ showsFaces: true })).toBe(false)
    expect(canPublishPhoto({ showsFaces: true, consent: 'yes' })).toBe(false)
    // A photo nobody has checked is treated as one with faces in it.
    expect(canPublishPhoto({})).toBe(false)
  })

  it('lets a crop step aside once the photo it came from can go up', () => {
    const waiting = [
      { id: 'whole', category: 'Boxing', showsFaces: true },
      { id: 'detail', category: 'Boxing', showsFaces: false, cropOf: 'whole' },
    ]
    expect(publishablePhotos(waiting).map(item => item.id)).toEqual(['detail'])
    expect(countAwaitingConsent(waiting)).toEqual({ Boxing: 1 })

    const agreed = [{ ...waiting[0], consent: true }, waiting[1]]
    expect(publishablePhotos(agreed).map(item => item.id)).toEqual(['whole'])
    expect(countAwaitingConsent(agreed)).toEqual({})
  })

  it('keeps every photo of people off the website until consent is recorded', () => {
    expect(galleryItems.length).toBeGreaterThan(0)
    for (const item of galleryItems) expect(canPublishPhoto(item)).toBe(true)
    for (const item of suppliedGalleryItems.filter(photo => !galleryItems.includes(photo))) {
      const original = suppliedGalleryItems.find(photo => photo.id === item.cropOf)
      expect(!canPublishPhoto(item) || canPublishPhoto(original)).toBe(true)
    }
  })

  it('gives every photo an album, a description, its size and a file that exists', () => {
    const ids = suppliedGalleryItems.map(item => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    const categories = photoAlbums.map(album => album.category)
    for (const item of suppliedGalleryItems) {
      expect(categories).toContain(item.category)
      expect(item.photoAlt.length).toBeGreaterThan(20)
      expect(item.width).toBeGreaterThan(0)
      expect(item.height).toBeGreaterThan(0)
      if (item.cropOf) expect(ids).toContain(item.cropOf)
      for (const file of [item.photo, item.thumb].filter(Boolean)) {
        expect(fs.existsSync(path.resolve('public', `.${file}`)), file).toBe(true)
      }
    }
  })

  it('records every photo, and every size of the homepage photos, in the image list', () => {
    const listed = new Map(manifest.map(entry => [entry.web_asset, entry]))
    for (const item of suppliedGalleryItems) {
      for (const file of [item.photo, item.thumb].filter(Boolean)) {
        expect(listed.has(file), file).toBe(true)
      }
      if (item.showsFaces === false) expect(listed.get(item.photo).shows_faces).toBe(false)
    }
    for (const heroPhoto of heroPhotos) {
      for (const file of [...srcSetFiles(heroPhoto.srcSet), ...srcSetFiles(heroPhoto.wideSrcSet)]) {
        const entry = listed.get(file)
        expect(entry, file).toBeTruthy()
        expect(fs.existsSync(path.resolve('public', `.${file}`)), file).toBe(true)
        expect(entry).toMatchObject({
          author: heroPhoto.author,
          licence: heroPhoto.licence,
          licence_url: heroPhoto.licenceUrl,
          source: heroPhoto.sourceUrl,
        })
      }
    }
  })
})

describe('photos page', () => {
  const walks = albumPhotos('Campaigns')

  it('groups the photos into albums named after our events', () => {
    renderPage(<Gallery />, '/gallery')
    const withPhotos = photoAlbums.filter(album => albumPhotos(album.category).length > 0)
    for (const album of withPhotos) {
      expect(screen.getByRole('heading', { level: 2, name: album.title })).toBeInTheDocument()
    }
    const links = within(screen.getByRole('navigation', { name: 'Photo albums' })).getAllByRole(
      'link',
    )
    expect(links.map(link => link.getAttribute('href'))).toEqual(
      withPhotos.map(album => `/gallery#${album.id}`),
    )
    expect(
      screen.getAllByText('More photos will go up once everyone in them has said yes.'),
    ).not.toHaveLength(0)
  })

  it('opens a photo larger and steps through its album with the buttons or arrow keys', () => {
    expect(walks.length).toBeGreaterThan(2)
    renderPage(<Gallery />, '/gallery')
    fireEvent.click(screen.getByRole('button', { name: `${walks[1].title}, see it larger` }))

    let dialog = screen.getByRole('dialog', { name: walks[1].title })
    expect(dialog).toHaveTextContent(`Photo 2 of ${walks.length}: Walks`)
    expect(within(dialog).getByRole('img', { name: walks[1].photoAlt })).toHaveAttribute(
      'src',
      walks[1].photo,
    )

    fireEvent.click(within(dialog).getByRole('button', { name: 'Next' }))
    dialog = screen.getByRole('dialog', { name: walks[2].title })
    expect(dialog).toHaveTextContent(`Photo 3 of ${walks.length}: Walks`)

    fireEvent.keyDown(dialog, { key: 'ArrowLeft' })
    expect(screen.getByRole('dialog', { name: walks[1].title })).toBeInTheDocument()

    // Going back from the first photo comes round to the last one.
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }))
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowLeft' })
    expect(screen.getByRole('dialog', { name: walks.at(-1).title })).toHaveTextContent(
      `Photo ${walks.length} of ${walks.length}: Walks`,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('has no accessibility problems that axe can find, open or closed', async () => {
    const { container } = renderPage(<Gallery />, '/gallery')
    expect(await axe(container)).toHaveNoViolations()
    fireEvent.click(screen.getByRole('button', { name: `${walks[0].title}, see it larger` }))
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('homepage', () => {
  it('opens on a photo of home and says where it is, who took it and under what licence', () => {
    renderPage(<Home />, '/')
    const [heroPhoto] = heroPhotos
    const photo = screen.getByRole('img', { name: heroPhoto.alt })
    expect(photo).toHaveAttribute('fetchpriority', 'high')
    const caption = photo.closest('figure')
    expect(caption).toHaveTextContent(heroPhoto.place)
    expect(
      within(caption).getByRole('link', { name: newTabName(heroPhoto.author) }),
    ).toHaveAttribute('href', heroPhoto.sourceUrl)
    expect(
      within(caption).getByRole('link', { name: newTabName(heroPhoto.licence) }),
    ).toHaveAttribute('href', heroPhoto.licenceUrl)
  })

  it('leaves the photos out in low-data mode', () => {
    localStorage.setItem('nqobizitha-low-data', 'true')
    renderPage(<Home />, '/')
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(screen.queryByText(heroPhotos[0].place, { exact: false })).not.toBeInTheDocument()
    // The photo strip says why it is empty instead of showing empty boxes.
    expect(screen.getByRole('heading', { name: 'In pictures' })).toBeInTheDocument()
    expect(screen.getByText(/Photos are hidden while low-data mode is on/)).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Photos of our work' })).not.toBeInTheDocument()
  })

  it('starts the photo strip with one photo from each kind of event, none repeated', () => {
    renderPage(<Home />, '/')
    const strip = screen.getByRole('region', { name: 'Photos of our work' })
    const shown = within(strip)
      .getAllByRole('img')
      .map(image =>
        galleryItems.find(item => [item.photo, item.thumb].includes(image.getAttribute('src'))),
      )
    expect(shown.every(Boolean)).toBe(true)
    expect(new Set(shown.map(item => item.category)).size).toBe(shown.length)

    const awards = activities.find(activity => activity.id === 'recognition-awards')
    const usedAbove = [campaigns[0].photo.src, awards.photo.src]
    expect(shown.some(item => usedAbove.includes(item.photo))).toBe(false)
  })
})
