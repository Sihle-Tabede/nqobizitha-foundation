// Netlify runs this once an hour. The code is src/hosts/netlifyHourly.ts, packed by `npm run build`.
export { default } from '../dist/netlifyHourly.js'
export const config = { schedule: '@hourly' }
