import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import App from '../App'
import { DemoAuthProvider } from '../context/DemoAuth'
import { PreferencesProvider } from '../context/Preferences'
import { galleryItems } from '../data/stories'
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

function renderPage(page, route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <PreferencesProvider>
        <DemoAuthProvider>{page}</DemoAuthProvider>
      </PreferencesProvider>
    </MemoryRouter>,
  )
}

// Waits for pages to load on demand, which is slow while every test file runs at once.
describe('moving between pages', { timeout: 15000 }, () => {
  it('shows the first page at once, then lets each new page rise into place', async () => {
    renderPage(<App />)
    // Pages load on demand, which takes longer while every test file runs at once.
    const home = await screen.findByRole(
      'heading',
      { name: 'One Bread Can Feed a Community.', level: 1 },
      { timeout: 5000 },
    )
    expect(home.closest('.page-enter')).toBeNull()

    const header = screen.getByRole('navigation', { name: 'Main' })
    fireEvent.click(within(header).getByRole('link', { name: 'About' }))
    const about = await screen.findByRole(
      'heading',
      { name: 'A local foundation, for the people of uPhongolo', level: 1 },
      { timeout: 5000 },
    )
    expect(about.closest('.page-enter')).not.toBeNull()
  })
})

describe('photos', () => {
  const album = galleryItems.filter(item => item.category === 'Campaigns')

  it('brings the next photo in from the side it was asked for', () => {
    expect(album.length).toBeGreaterThan(1)
    renderPage(<Gallery />, '/gallery')
    fireEvent.click(screen.getByRole('button', { name: `${album[0].title}, see it larger` }))
    let photo = within(screen.getByRole('dialog')).getByRole('img', { name: album[0].photoAlt })
    // The photo that was clicked opens where it is, without sliding.
    expect(photo.className).not.toMatch(/slide-in/)

    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    photo = within(screen.getByRole('dialog')).getByRole('img', { name: album[1].photoAlt })
    expect(photo).toHaveClass('slide-in-next')

    fireEvent.click(screen.getByRole('button', { name: 'Previous' }))
    photo = within(screen.getByRole('dialog')).getByRole('img', { name: album[0].photoAlt })
    expect(photo).toHaveClass('slide-in-previous')
  })

  it('slides the homepage photos the way they were moved, and only then', () => {
    renderPage(<Home />)
    const strip = screen.getByRole('region', { name: 'Photos of our work' })
    const photos = () => within(strip).getAllByRole('img')
    expect(photos().some(photo => photo.closest('[class*="slide-in"]'))).toBe(false)

    fireEvent.click(screen.getByRole('button', { name: 'Next photos' }))
    expect(photos().every(photo => photo.closest('.slide-in-next'))).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Previous photos' }))
    expect(photos().every(photo => photo.closest('.slide-in-previous'))).toBe(true)
  })
})

describe('movement in the stylesheet', () => {
  const css = readFileSync(join(process.cwd(), 'src', 'index.css'), 'utf8')
  const start = css.indexOf('@media (prefers-reduced-motion: no-preference) {')

  // The block from `start` to its own closing brace.
  let motion = ''
  for (let index = css.indexOf('{', start), depth = 0; index < css.length; index += 1) {
    if (css[index] === '{') depth += 1
    else if (css[index] === '}' && (depth -= 1) === 0) {
      motion = css.slice(start, index + 1)
      break
    }
  }
  const everywhereElse = css.replace(motion, '')

  it('moves things only for people who have not asked their device for less motion', () => {
    expect(start).toBeGreaterThan(-1)
    const moving = [
      '.page-enter',
      '.rise-in',
      '.fade-in',
      '.drop-in',
      '.slide-in-next',
      '.slide-in-previous',
      '.just-changed',
      '.dialog[open]',
      '::details-content',
      '.btn:active',
    ]
    for (const selector of moving) {
      expect(motion).toContain(selector)
      expect(everywhereElse).not.toContain(selector)
    }
  })

  it('times each movement with the motion tokens and lets go of it when it ends', () => {
    const animations = motion.match(/animation:[^;]+;/g)
    expect(animations.length).toBeGreaterThan(5)
    for (const animation of animations) {
      expect(animation).toMatch(/var\(--duration-(base|reveal|highlight)\)/)
      // "backwards" leaves nothing moved once it ends, which would upset sticky parts of the page.
      expect(animation).toMatch(/ backwards;$/)
    }
  })
})
