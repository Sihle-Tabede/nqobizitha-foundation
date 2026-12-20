import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Logo from '../components/Logo'

describe('logo', () => {
  it('draws the mark in flat colours, with nothing to download', () => {
    const { container } = render(<Logo />)
    const emblem = container.querySelector('svg')
    expect(container.querySelector('img')).toBeNull()
    expect(emblem).toHaveAttribute('aria-hidden', 'true')
    expect(emblem.querySelectorAll('linearGradient, radialGradient, filter')).toHaveLength(0)
    expect(emblem.querySelector('.fill-logo-green')).not.toBeNull()
    // Four hands around one loaf.
    expect(emblem.querySelectorAll('.stroke-logo-gold > g')).toHaveLength(4)
    expect(emblem.querySelectorAll('path.fill-surface')).toHaveLength(1)
  })

  it('draws the name in the colour of the words around it', () => {
    const { container } = render(<Logo />)
    const wordmark = container.querySelectorAll('svg')[1]
    expect(wordmark).toHaveAttribute('aria-hidden', 'true')
    expect(wordmark).toHaveAttribute('fill', 'currentColor')
    expect(wordmark.querySelectorAll('path')).toHaveLength('NQOBIZITHA'.length)
  })

  it('leaves the name to say who we are', () => {
    const { container } = render(<Logo subtitle="Foundation admin" />)
    expect(container).toHaveTextContent('Nqobizitha Foundation admin')
  })

  it('gives the favicon the same flat colours as the logo tokens', () => {
    const tokens = readFileSync(join(process.cwd(), 'src', 'styles', 'tokens.css'), 'utf8')
    const colourOf = name =>
      '#' +
      tokens
        .match(new RegExp(`--${name}: (\\d+) (\\d+) (\\d+);`))
        .slice(1)
        .map(channel => Number(channel).toString(16).padStart(2, '0'))
        .join('')
    const favicon = readFileSync(join(process.cwd(), 'public', 'favicon.svg'), 'utf8')
    expect(favicon).not.toMatch(/Gradient|<filter/)
    expect(favicon).toContain(`fill="${colourOf('logo-green')}"`)
    expect(favicon).toContain(`stroke="${colourOf('logo-gold')}"`)
    expect(favicon).toContain(`fill="${colourOf('surface')}"`)
  })
})
