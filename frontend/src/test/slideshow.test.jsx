import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import HeroSlideshow, { slideTime } from '../components/HeroSlideshow'
import { Button, Image, Loading } from '../components/ui'
import { PreferencesProvider } from '../context/Preferences'
import { heroPhotos } from '../data/content'

const show = ui =>
  render(
    <MemoryRouter>
      <PreferencesProvider>{ui}</PreferencesProvider>
    </MemoryRouter>,
  )
const photo = index => document.querySelector(`img[src="${heroPhotos[index].src}"]`)
const onScreen = index => screen.queryByRole('img', { name: heroPhotos[index].alt }) !== null
const arrive = index => fireEvent.load(photo(index))
const wait = time => act(() => vi.advanceTimersByTime(time))
const press = name => fireEvent.click(screen.getByRole('button', { name }))

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  delete window.matchMedia
  localStorage.clear()
})

describe('homepage slideshow', () => {
  it('downloads each photo only when its turn comes, and keeps the last one up until then', () => {
    show(<HeroSlideshow photos={heroPhotos} />)
    wait(slideTime * 3)
    expect(photo(1)).toBeNull()

    arrive(0)
    wait(slideTime)
    expect(photo(1)).not.toBeNull()
    expect(photo(2)).toBeNull()
    expect(onScreen(0)).toBe(true)

    arrive(1)
    expect(onScreen(1)).toBe(true)
    expect(onScreen(0)).toBe(false)
    expect(screen.getByRole('link', { name: new RegExp(heroPhotos[1].author) })).toHaveAttribute(
      'href',
      heroPhotos[1].sourceUrl,
    )
  })

  it('can be paused, and stops by itself once someone picks a photo', () => {
    show(<HeroSlideshow photos={heroPhotos} />)
    arrive(0)
    press('Pause the photos')
    wait(slideTime * 3)
    expect(photo(1)).toBeNull()

    press('Play the photos')
    press('Next photo')
    expect(screen.getByRole('status')).toHaveTextContent('on its way')
    arrive(1)
    expect(screen.queryByRole('status')).toBeNull()
    expect(onScreen(1)).toBe(true)
    wait(slideTime * 3)
    expect(onScreen(1)).toBe(true)

    press('Previous photo')
    expect(onScreen(0)).toBe(true)
  })

  it('skips a photo that will not load', () => {
    show(<HeroSlideshow photos={heroPhotos} />)
    arrive(0)
    press('Next photo')
    fireEvent.error(photo(1))
    expect(onScreen(0)).toBe(true)
    press('Next photo')
    arrive(2)
    expect(onScreen(2)).toBe(true)
  })

  it('does not start by itself when the device asks for less motion', () => {
    window.matchMedia = () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    })
    show(<HeroSlideshow photos={heroPhotos} />)
    arrive(0)
    wait(slideTime * 3)
    expect(photo(1)).toBeNull()
    expect(screen.getByRole('button', { name: 'Play the photos' })).toBeInTheDocument()
  })

  it('has no accessibility problems that axe can find', async () => {
    vi.useRealTimers()
    const { container } = show(<HeroSlideshow photos={heroPhotos} />)
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('waiting', () => {
  const spinner = container => container.querySelector('svg.motion-safe\\:animate-spin')

  it('turns a spinner beside words that say what is happening', () => {
    const { container } = show(<Loading>Loading your nominations…</Loading>)
    expect(screen.getByRole('status')).toHaveTextContent('Loading your nominations…')
    expect(spinner(container)).toHaveAttribute('aria-hidden', 'true')
  })

  it('stops a busy button from being pressed twice', () => {
    const { container } = show(<Button busy>Saving…</Button>)
    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled()
    expect(spinner(container)).not.toBeNull()
  })

  it('turns one over a photo someone opened until it arrives', () => {
    const { container } = show(<Image spinner src="/a.webp" alt="A hill" />)
    expect(spinner(container)).not.toBeNull()
    fireEvent.load(screen.getByRole('img'))
    expect(spinner(container)).toBeNull()
  })
})
