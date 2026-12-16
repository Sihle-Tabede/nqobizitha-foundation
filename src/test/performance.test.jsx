import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../App'
import { DemoAuthProvider } from '../context/DemoAuth'
import { PreferencesProvider, prefersLowData } from '../context/Preferences'
import { leadPhotos, preloadLeadPhoto } from '../lib/leadPhotos'
import { loadPage, pageHasArrived, preloadPage } from '../lib/pages'
import Activities from '../pages/Activities'
import Campaigns from '../pages/Campaigns'
import Gallery from '../pages/Gallery'
import Home from '../pages/Home'

function renderAt(ui, path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <PreferencesProvider>
        <DemoAuthProvider>{ui}</DemoAuthProvider>
      </PreferencesProvider>
    </MemoryRouter>,
  )
}

// The files the browser can choose from for the first photo, as the page renders it:
// each <source> of its <picture>, then the <img> itself.
function firstPhotoChoices(container) {
  const img = container.querySelector('img')
  const sources = [...(img.closest('picture')?.querySelectorAll('source') ?? [])]
  return {
    sources: sources.map(source => ({
      media: source.getAttribute('media'),
      srcSet: source.getAttribute('srcset'),
      sizes: source.getAttribute('sizes'),
    })),
    img: {
      src: img.getAttribute('src'),
      srcSet: img.getAttribute('srcset'),
      sizes: img.getAttribute('sizes'),
    },
  }
}

afterEach(() => {
  document.head.querySelectorAll('link[rel="preload"]').forEach(link => link.remove())
  localStorage.clear()
})

describe('first photo downloaded early', () => {
  it.each([
    ['/', <Home key="home" />],
    ['/campaigns', <Campaigns key="campaigns" />],
    ['/activities', <Activities key="activities" />],
    ['/gallery', <Gallery key="gallery" />],
  ])('asks for the same file the page at %s shows', (path, page) => {
    const { container } = renderAt(page, path)
    const { sources, img } = firstPhotoChoices(container)
    const hints = leadPhotos[path]
    expect(hints).toHaveLength(sources.length + 1)

    for (const hint of hints) {
      const source = sources.find(candidate => candidate.media === hint.media)
      if (source) {
        expect(source.srcSet).toBe(hint.srcSet ?? hint.src)
        expect(source.sizes).toBe(hint.sizes ?? null)
        continue
      }
      // Otherwise it is the plain <img>, used on every screen no <source> covers.
      if (sources.length) expect(hint.media).toBe(`not all and ${sources[0].media}`)
      else expect(hint.media).toBeUndefined()
      if (hint.srcSet) {
        expect(img.srcSet).toBe(hint.srcSet)
        expect(img.sizes).toBe(hint.sizes)
      } else {
        expect(img.src).toBe(hint.src)
        expect(img.srcSet).toBeNull()
      }
    }
  })

  it('adds preload links that let the browser choose the size', () => {
    preloadLeadPhoto('/')
    const links = [...document.head.querySelectorAll('link[rel="preload"][as="image"]')]
    expect(links).toHaveLength(2)
    for (const link of links) {
      expect(link).toHaveAttribute('media')
      expect(link).toHaveAttribute('imagesrcset')
      expect(link).toHaveAttribute('imagesizes', '100vw')
      expect(link).toHaveAttribute('fetchpriority', 'high')
      // No href: a browser that can't choose from the list fetches nothing extra.
      expect(link).not.toHaveAttribute('href')
    }
  })

  it('adds nothing for a page that opens with words', () => {
    preloadLeadPhoto('/about')
    expect(document.head.querySelector('link[rel="preload"]')).toBeNull()
  })

  it('knows when low-data mode is on before the page draws', () => {
    expect(prefersLowData()).toBe(false)
    localStorage.setItem('nqobizitha-low-data', 'true')
    expect(prefersLowData()).toBe(true)
  })
})

describe('page code', () => {
  it('downloads each page once and remembers that it arrived', async () => {
    expect(pageHasArrived('/about')).toBe(false)
    const first = loadPage('/about')
    expect(loadPage('/about')).toBe(first)
    const module = await first
    expect(typeof module.default).toBe('function')
    expect(pageHasArrived('/about')).toBe(true)
  })

  it('treats the homepage as always here and ignores unknown pages', async () => {
    expect(pageHasArrived('/')).toBe(true)
    expect(() => preloadPage('/no-such-page')).not.toThrow()
    await expect(loadPage('/no-such-page')).rejects.toThrow('No page for /no-such-page')
  })

  it('shows a thin bar while a clicked page is on its way, then removes it', async () => {
    renderAt(<App />)
    expect(pageHasArrived('/programmes')).toBe(false)
    const header = screen.getByRole('banner')
    fireEvent.click(within(header).getAllByRole('link', { name: 'Our work' })[0])
    expect(document.querySelector('.page-loading-bar')).not.toBeNull()

    // The test runner prepares the page's code on first use, which can take a while.
    await screen.findByRole(
      'heading',
      { level: 1, name: 'What we do, and who it’s for' },
      { timeout: 10000 },
    )
    expect(document.querySelector('.page-loading-bar')).toBeNull()
  }, 15000)
})
