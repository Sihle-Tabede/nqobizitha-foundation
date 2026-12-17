/*
 * Whether accounts are open in this build, and where the API is (docs/api-contract.md).
 *
 * VITE_API_BASE_URL is the API's address, such as /api/v1. It is an address, never a secret.
 * `npm run dev` sets it (.env.development) and sends it on to the API in ../backend. A build
 * without it has accounts closed: the website says so, offers a guest visit instead, and the
 * code that talks to the API is left out of the build.
 *
 * Kept apart from src/lib/api.js on purpose: the whole site reads this switch, and if it
 * imported api.js to do so, the API code would be in every build.
 */
export const API_BASE = import.meta.env.VITE_API_BASE_URL || ''
export const ACCOUNTS_OPEN = Boolean(import.meta.env.VITE_API_BASE_URL)
