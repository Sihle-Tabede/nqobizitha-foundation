// Netlify's way in to /api/v1/*. The code is src/hosts/netlifyApi.ts, which `npm run build` packs
// into one file: Netlify can't load some of the packages it uses otherwise.
export { default } from '../dist/netlifyApi.js'
export const config = { path: '/api/v1/*' }
