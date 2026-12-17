import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { shared } from './vite.config.js'

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@shared': shared } },
  test: {
    environment: 'jsdom',
    // The API in ../backend has its own tests (cd backend && npm test).
    include: ['src/**/*.test.{js,jsx}'],
    setupFiles: './src/test/setup.js',
    // The real API, for the account tests (src/test/apiServer.js). Needs `npm install` in ../backend.
    globalSetup: './src/test/apiServer.js',
    restoreMocks: true,
  },
})
