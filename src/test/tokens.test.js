import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import config from '../../tailwind.config.js'

const tokens = readFileSync(join(process.cwd(), 'src', 'styles', 'tokens.css'), 'utf8')

function flatten(value, name = '') {
  if (typeof value === 'string') return [[name, value]]
  return Object.entries(value).flatMap(([key, inner]) =>
    flatten(inner, name ? `${name}-${key}` : key),
  )
}

describe('colour tokens', () => {
  const colours = flatten(config.theme.extend.colors)

  it('lets every colour take an opacity, as overlays such as bg-primary-950/80 need', () => {
    expect(colours.length).toBeGreaterThan(0)
    for (const [name, value] of colours) {
      expect(value, name).toMatch(/^rgb\(var\(--[a-z0-9-]+\) \/ <alpha-value>\)$/)
    }
  })

  it('only uses colours that tokens.css defines', () => {
    for (const [name, value] of colours) {
      const variable = value.match(/var\((--[a-z0-9-]+)\)/)[1]
      expect(tokens, `${name} uses ${variable}`).toContain(`${variable}:`)
    }
  })
})
