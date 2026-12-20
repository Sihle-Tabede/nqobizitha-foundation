/* `npm run build`: the server and its jobs, and the same API for Netlify. */
import { build } from 'esbuild'

const shared = { bundle: true, platform: 'node', target: 'node22', format: 'esm', outdir: 'dist', logLevel: 'info' }

await build({ ...shared, entryPoints: { server: 'src/index.ts', cli: 'src/cli.ts' }, packages: 'external' })

// Netlify: every package inside the file, except argon2, which is compiled code.
await build({
  ...shared,
  entryPoints: ['src/hosts/netlifyApi.ts', 'src/hosts/netlifyHourly.ts'],
  external: ['argon2', 'pg-native'],
  // Older packages still call require(), which a module has to make for itself.
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
})
