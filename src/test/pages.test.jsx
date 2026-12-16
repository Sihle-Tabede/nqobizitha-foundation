import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { DemoAuthProvider } from '../context/DemoAuth'
import { PreferencesProvider } from '../context/Preferences'
import Gallery from '../pages/Gallery'
import Home from '../pages/Home'
import Nominate from '../pages/Nominate'

// What the homepage and the photos page do when there is no photo they may show.
vi.mock('../data/stories', async importOriginal => ({
  ...(await importOriginal()),
  galleryItems: [],
}))

function renderPage(page, path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <PreferencesProvider>
        <DemoAuthProvider>{page}</DemoAuthProvider>
      </PreferencesProvider>
    </MemoryRouter>,
  )
}

describe('homepage', () => {
  it('leaves out the photo section while no photo is approved', () => {
    renderPage(<Home />)
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'In pictures' })).not.toBeInTheDocument()
  })
})

describe('photos page', () => {
  it('explains the wait and points to Facebook while no photo can go up', () => {
    renderPage(<Gallery />, '/gallery')
    expect(
      screen.getByRole('heading', { name: 'We’re still asking for permission' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Photo albums' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /See photos on Facebook/ })).toBeInTheDocument()
  })
})

describe('practice nomination form', () => {
  it('lists what needs fixing at the top, starting with the missing category', async () => {
    renderPage(<Nominate />, '/awards/nominate')
    fireEvent.click(screen.getByRole('button', { name: 'Check my nomination' }))
    const title = screen.getByRole('heading', { name: 'There are 6 things to fix' })
    await waitFor(() => expect(title.parentElement).toHaveFocus())
    const problems = within(title.parentElement).getAllByRole('link')
    expect(problems[0]).toHaveTextContent('Choose a category.')

    fireEvent.click(problems[0])
    const category = screen.getByRole('combobox', { name: 'Award category' })
    expect(category).toHaveFocus()
    expect(category).toHaveAccessibleDescription('Choose a category.')
    // The summary reads the problems out, so the messages under the fields stay quiet.
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('takes you from the list to the question that still needs an answer', async () => {
    renderPage(<Nominate />, '/awards/nominate?category=1')
    fireEvent.click(screen.getByRole('button', { name: 'Check my nomination' }))
    const title = await screen.findByRole('heading', { name: /things to fix$/ })
    fireEvent.click(
      within(title.parentElement).getByRole('link', {
        name: 'Enter a name that is at least 3 letters long.',
      }),
    )
    const name = screen.getByRole('textbox', { name: 'Their name' })
    expect(name).toHaveFocus()
    expect(name).toHaveAttribute('aria-invalid', 'true')
    expect(name).toHaveAccessibleDescription(
      'The name people know them by. Enter a name that is at least 3 letters long.',
    )

    // Fixing an answer takes it off the list.
    const before = within(title.parentElement).getAllByRole('link').length
    fireEvent.change(name, { target: { value: 'Sample Person' } })
    expect(within(title.parentElement).getAllByRole('link')).toHaveLength(before - 1)
  })

  it('asks about you when you nominate yourself', () => {
    renderPage(<Nominate />, '/awards/nominate?category=1')
    fireEvent.click(screen.getByRole('radio', { name: 'Myself' }))
    expect(screen.getByRole('textbox', { name: 'Your name' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'What do you do?' })).toBeInTheDocument()
    expect(
      screen.getByRole('textbox', { name: 'Why do you deserve this award?' }),
    ).toBeInTheDocument()
  })

  it('asks about the business, not a person, in a business category', () => {
    renderPage(<Nominate />, '/awards/nominate?category=9')
    expect(screen.getByRole('radio', { name: 'Another business' })).toBeChecked()
    expect(screen.getByRole('textbox', { name: 'Business name' })).toBeInTheDocument()
    expect(
      screen.getByRole('textbox', { name: 'Why does it deserve this award?' }),
    ).toBeInTheDocument()
  })

  it('shows the answers back with the same questions, and sends nothing', async () => {
    renderPage(<Nominate />, '/awards/nominate?category=1')
    fireEvent.click(screen.getByRole('radio', { name: 'Myself' }))
    const answers = {
      'Your name': 'Sample Person',
      'Area or community': 'Pongola',
      'What do you do?': 'Runs a soup kitchen',
      'Why do you deserve this award?':
        'Cooks every Saturday for children who would otherwise go without a meal.',
    }
    for (const [question, answer] of Object.entries(answers)) {
      fireEvent.change(screen.getByRole('textbox', { name: question }), {
        target: { value: answer },
      })
    }
    for (const box of screen.getAllByRole('checkbox')) fireEvent.click(box)
    fireEvent.click(screen.getByRole('button', { name: 'Check my nomination' }))

    const heading = screen.getByRole('heading', { name: 'Check what you wrote' })
    await waitFor(() => expect(heading).toHaveFocus())
    expect(screen.getByText('This has not been sent to anyone.')).toBeInTheDocument()
    expect(screen.getByText('Who are you nominating?').nextElementSibling).toHaveTextContent(
      'Myself',
    )
    expect(screen.getByText('Your name').nextElementSibling).toHaveTextContent('Sample Person')
  })
})
