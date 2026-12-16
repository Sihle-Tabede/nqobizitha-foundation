/**
 * Whether this build includes the admin preview: the workspace at /admin and the
 * "Open the admin preview" button on the sign-in page.
 *
 * It is on while developing (`npm run dev` reads .env.development) and off in every
 * other build unless VITE_ENABLE_ADMIN_PREVIEW=true is set when building. When it is
 * off, the workspace's code is left out of the build altogether.
 *
 * It is not a lock. Anyone who can open the preview can use it, which is why it only
 * ever keeps drafts in the browser and never changes the website.
 *
 * src/App.jsx repeats this check where it loads the workspace, on purpose: the build
 * can only leave the workspace out when the check is written out at that spot.
 */
export const ADMIN_PREVIEW_ENABLED = import.meta.env.VITE_ENABLE_ADMIN_PREVIEW === 'true'
