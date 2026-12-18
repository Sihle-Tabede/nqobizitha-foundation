import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { defineConfig, loadEnv, runnerImport } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

// The rules the website and the API both use (../shared), imported as '@shared/…'.
export const shared = fileURLToPath(new URL('../shared', import.meta.url))

/*
 * Everything in public/ is copied into a build, where anyone with the address could open it.
 * This takes out the photos that may not go up yet (canPublishPhoto in src/data/stories.js).
 */
function leaveOutUnapprovedPhotos() {
  let out
  return {
    name: 'leave-out-unapproved-photos',
    apply: 'build',
    configResolved(config) {
      out = join(config.root, config.build.outDir)
    },
    async closeBundle() {
      const { module } = await runnerImport('./src/data/stories.js', { configFile: false })
      const { suppliedGalleryItems: photos, canPublishPhoto } = module
      const files = item => [item.photo, item.thumb].filter(Boolean)
      const approved = new Set(photos.filter(canPublishPhoto).flatMap(files))
      const held = photos.filter(item => !canPublishPhoto(item)).flatMap(files)
      for (const file of held) if (!approved.has(file)) await rm(join(out, file), { force: true })
    },
  }
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), ['VITE_', 'API_PROXY_'])
  // `npm run dev` passes the API's address (/api/v1) on to the API in ../backend, so the website
  // and the API share one address, as they do when the site is live (.env.development).
  const proxy =
    command === 'serve' && env.API_PROXY_TARGET && env.VITE_API_BASE_URL
      ? { [env.VITE_API_BASE_URL]: { target: env.API_PROXY_TARGET, changeOrigin: false } }
      : undefined
  return {
    plugins: [react(), leaveOutUnapprovedPhotos()],
    resolve: { alias: { '@shared': shared } },
    // The shared folder sits beside this one, so the dev server may read it too.
    server: { proxy, fs: { allow: ['.', shared] } },
  }
})
