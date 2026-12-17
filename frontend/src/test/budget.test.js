import { statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { activities, campaigns, heroPhoto, programmes } from '../data/content'
import { galleryItems } from '../data/stories'

// Photo sizes the site can afford on a slow phone connection. Code sizes are
// checked after the build by scripts/check-budget.mjs.
const KB = 1024
const budget = {
  // Photos on the first screen, on cards and in the photo grid.
  page: 90 * KB,
  // A photo opened larger in the photo viewer.
  viewer: 200 * KB,
}

const filesIn = srcSet => (srcSet ? srcSet.split(',').map(entry => entry.trim().split(' ')[0]) : [])
const sizeOf = path => statSync(join(process.cwd(), 'public', path)).size

const pagePhotos = new Set([
  heroPhoto.src,
  ...filesIn(heroPhoto.srcSet),
  ...filesIn(heroPhoto.wideSrcSet),
  ...[...programmes, ...campaigns, ...activities]
    .map(item => item.photo)
    .filter(Boolean)
    .flatMap(photo => [photo.src, ...filesIn(photo.srcSet), photo.tall?.src].filter(Boolean)),
  // Every photo that can go up appears in the grid, at its thumbnail size if it has one.
  ...galleryItems.map(item => item.thumb || item.photo),
])
const viewerPhotos = new Set(galleryItems.map(item => item.photo))

describe('photo budget', () => {
  it.each([...pagePhotos])('%s is small enough for a page', path => {
    expect(
      sizeOf(path),
      `Make ${path} ${budget.page / KB} KB or less, or give it a smaller copy`,
    ).toBeLessThanOrEqual(budget.page)
  })

  it.each([...viewerPhotos])('%s is small enough for the photo viewer', path => {
    expect(
      sizeOf(path),
      `Compress ${path} to ${budget.viewer / KB} KB or less before it goes up`,
    ).toBeLessThanOrEqual(budget.viewer)
  })
})
