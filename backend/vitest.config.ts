import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    // Argon2id and PGlite take a moment.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
})
