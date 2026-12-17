import { readdir, readFile } from 'node:fs/promises'
import { extname, join, relative } from 'node:path'

const root = process.cwd()
const sourceRoot = join(root, 'src')
const allowedRawFiles = new Set([
  'src/styles/tokens.css',
])

async function walk(directory, extensions = ['.js', '.jsx', '.css']) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) files.push(...await walk(path, extensions))
    else if (extensions.includes(extname(entry.name))) files.push(path)
  }
  return files
}

const directPalette = /\b(?:bg|text|border|ring|fill|stroke|from|via|to)-(?:emerald|green|amber|yellow|orange|red|rose|sky|blue|slate|gray|zinc|stone|neutral)-\d{2,3}\b/
const arbitraryColor = /\b(?:bg|text|border|ring|fill|stroke|from|via|to)-\[(?:#[0-9a-fA-F]+|(?:rgb|hsl)a?\([^\\]]+\))\]/
// The design is flat: one solid colour per surface, with no gradients, blur or glow.
const gradient = /(?:linear|radial|conic)-gradient\s*\(|\bbg-gradient-to-[\w-]+|\bbg-(?:linear|radial|conic)-[\w-]+|<(?:linear|radial)Gradient\b/
const blur = /\bbackdrop-(?:blur|filter)\b|backdrop-filter\s*:|\bblur\(|\bblur-(?:sm|md|lg|xl|2xl|3xl)\b/
const glow = /\bshadow-\[|\bdrop-shadow\b/
const rawColor = /#[0-9a-fA-F]{3,8}\b|(?:rgb|rgba|hsl|hsla)\([^)]*\)/

const failures = []
for (const file of await walk(sourceRoot)) {
  const content = await readFile(file, 'utf8')
  const relativePath = relative(root, file).replaceAll('\\', '/')
  if (!allowedRawFiles.has(relativePath)) {
    if (rawColor.test(content)) failures.push(`${relativePath}: raw hex/rgb/hsl value`)
  }
  if (directPalette.test(content)) failures.push(`${relativePath}: direct Tailwind palette class`)
  if (arbitraryColor.test(content)) failures.push(`${relativePath}: arbitrary Tailwind colour class`)
  if (gradient.test(content)) failures.push(`${relativePath}: gradient (use one flat colour)`)
  if (blur.test(content)) failures.push(`${relativePath}: blur (use a solid surface)`)
  if (glow.test(content)) failures.push(`${relativePath}: custom shadow (use shadow-soft or shadow-modal)`)
}

// index.html needs one raw colour (the browser's theme colour), but no gradients or blur.
const page = await readFile(join(root, 'index.html'), 'utf8')
if (gradient.test(page)) failures.push('index.html: gradient (use one flat colour)')
if (blur.test(page)) failures.push('index.html: blur (use a solid surface)')

// SVG files in public (the favicon) carry their own colours, but stay flat like everything else.
for (const file of await walk(join(root, 'public'), ['.svg'])) {
  const content = await readFile(file, 'utf8')
  const relativePath = relative(root, file).replaceAll('\\', '/')
  if (gradient.test(content)) failures.push(`${relativePath}: gradient (use one flat colour)`)
  if (/<filter\b/.test(content)) failures.push(`${relativePath}: filter effect (keep it flat)`)
}

if (failures.length) {
  console.error(`Token consistency check failed (${failures.length} finding(s)):`)
  for (const failure of [...new Set(failures)]) console.error(`- ${failure}`)
  process.exit(1)
}

console.log('Token consistency check passed.')
