import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

// The rules the website and the API both use (../shared), imported as '@shared/…'.
export const shared = fileURLToPath(new URL('../shared', import.meta.url))

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), ['VITE_', 'API_PROXY_'])
  // `npm run dev` passes the API's address (/api/v1) on to the API in ../backend, so the website
  // and the API share one address, as they do when the site is live (.env.development).
  const proxy =
    command === 'serve' && env.API_PROXY_TARGET && env.VITE_API_BASE_URL
      ? { [env.VITE_API_BASE_URL]: { target: env.API_PROXY_TARGET, changeOrigin: false } }
      : undefined
  return {
    plugins: [react()],
    resolve: { alias: { '@shared': shared } },
    // The shared folder sits beside this one, so the dev server may read it too.
    server: { proxy, fs: { allow: ['.', shared] } },
  }
})
