// Fails the build check when the code people download grows past what a slow phone
// connection can take in about two seconds. Run after `npm run build`.
// Photo sizes are checked by src/test/budget.test.js.
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const assets = join(process.cwd(), 'dist', 'assets')
const kb = bytes => Math.round((bytes / 1024) * 10) / 10

// Sizes after compression, as hosts send them. The main script is mostly React itself.
const budget = {
  mainScript: 112,
  pageScript: 15,
  styles: 10,
}

const html = await readFile(join(process.cwd(), 'dist', 'index.html'), 'utf8')
const mainScript = html.match(/<script[^>]+src="\/assets\/([^"]+\.js)"/)?.[1]
if (!mainScript) throw new Error('Run npm run build first: dist/index.html has no main script.')

const failures = []
const rows = []
for (const name of await readdir(assets)) {
  if (!/\.(js|css)$/.test(name)) continue
  const size = kb(gzipSync(await readFile(join(assets, name)), { level: 9 }).length)
  const kind = name.endsWith('.css') ? 'styles' : name === mainScript ? 'mainScript' : 'pageScript'
  rows.push([kind, name, size])
  if (size > budget[kind])
    failures.push(`${name} is ${size} KB, over the ${budget[kind]} KB budget`)
}

const largest = kind => rows.filter(row => row[0] === kind).sort((a, b) => b[2] - a[2])[0]
for (const kind of Object.keys(budget)) {
  const row = largest(kind)
  if (row)
    console.log(`${kind.padEnd(10)} largest ${row[1]} ${row[2]} KB (budget ${budget[kind]} KB)`)
}

if (failures.length) {
  console.error(`\nOver budget:\n- ${failures.join('\n- ')}`)
  console.error(
    'Split the code, remove what is unused, or agree a new budget in docs/front-end-principles.md.',
  )
  process.exit(1)
}
console.log('Code sizes are within budget.')
