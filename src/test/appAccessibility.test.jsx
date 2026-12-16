import { render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from '../App'
import { DemoAuthProvider } from '../context/DemoAuth'
import { PreferencesProvider } from '../context/Preferences'

describe('initial route focus', () => {
  it('leaves initial keyboard focus available for the skip link', async () => {
    render(
      <StrictMode>
        <MemoryRouter>
          <PreferencesProvider>
            <DemoAuthProvider>
              <App />
            </DemoAuthProvider>
          </PreferencesProvider>
        </MemoryRouter>
      </StrictMode>,
    )

    // The page's code loads on demand, which takes longer while every test file runs at once.
    await screen.findByRole(
      'heading',
      { name: 'One Bread Can Feed a Community.', level: 1 },
      { timeout: 5000 },
    )
    await waitFor(() => {
      expect(document.activeElement).not.toBe(screen.getByRole('main'))
    })
  })
})
