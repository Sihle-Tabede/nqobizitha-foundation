import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('admin build isolation', () => {
  it('requires an explicit environment flag before mounting the admin workspace', () => {
    const source = readFileSync(join(process.cwd(), 'src', 'App.jsx'), 'utf8')
    expect(source).toContain("import.meta.env.VITE_ENABLE_ADMIN_PREVIEW === 'true'")
  })

  it('adds noindex metadata for admin routes', () => {
    const source = readFileSync(join(process.cwd(), 'src', 'App.jsx'), 'utf8')
    expect(source).toContain("robots.setAttribute('content', 'noindex, nofollow')")
  })
})
