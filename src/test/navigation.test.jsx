import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import Navbar from '../components/Navbar'
import { DemoAuthProvider } from '../context/DemoAuth'
import { PreferencesProvider } from '../context/Preferences'

function renderHeader(path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <PreferencesProvider>
        <DemoAuthProvider>
          <Navbar />
        </DemoAuthProvider>
      </PreferencesProvider>
    </MemoryRouter>,
  )
}

describe('site header', () => {
  it('names the home link with the words people can see', () => {
    renderHeader()
    expect(screen.getByRole('link', { name: 'Nqobizitha Foundation, home' })).toHaveAttribute(
      'href',
      '/',
    )
  })

  it('opens the phone menu, then closes it with Escape and puts focus back on the button', () => {
    renderHeader()
    const button = screen.getByRole('button', { name: 'Menu' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('navigation', { name: 'Menu' })).not.toBeInTheDocument()

    fireEvent.click(button)
    expect(screen.getByRole('navigation', { name: 'Menu' })).toBeInTheDocument()
    expect(button).toHaveAccessibleName('Close')
    expect(button).toHaveAttribute('aria-expanded', 'true')

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('navigation', { name: 'Menu' })).not.toBeInTheDocument()
    expect(button).toHaveAccessibleName('Menu')
    expect(button).toHaveFocus()
  })

  it('closes the phone menu once a page is chosen', () => {
    renderHeader()
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }))
    const menu = screen.getByRole('navigation', { name: 'Menu' })
    fireEvent.click(within(menu).getByRole('link', { name: 'About' }))
    expect(screen.queryByRole('navigation', { name: 'Menu' })).not.toBeInTheDocument()
  })

  it('marks the section people are in', () => {
    renderHeader('/awards/nominate')
    const main = screen.getByRole('navigation', { name: 'Main' })
    expect(within(main).getByRole('link', { name: 'Awards' })).toHaveAttribute(
      'aria-current',
      'true',
    )
  })
})
