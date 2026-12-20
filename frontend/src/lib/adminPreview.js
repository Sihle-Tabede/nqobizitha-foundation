import { ACCOUNTS_OPEN } from './accountsOpen'

/**
 * Whether this build includes the admin preview: the practice workspace at /admin for builds
 * without the API, and the "Open the admin preview" button on the sign-in page.
 *
 * It is off in every build unless VITE_ENABLE_ADMIN_PREVIEW=true is set when building. When it is
 * off, the workspace's code is left out of the build altogether.
 *
 * It is not a lock. Anyone who can open the preview can use it, which is why it only
 * ever keeps drafts in the browser and never changes the website.
 *
 * src/App.jsx repeats this check where it loads the workspace, on purpose: the build
 * can only leave the workspace out when the check is written out at that spot.
 */
export const ADMIN_PREVIEW_ENABLED = import.meta.env.VITE_ENABLE_ADMIN_PREVIEW === 'true'

/**
 * Whether this build has an admin for staff to go to: the real one (src/admin/live/), which comes
 * with the API and its sign-in, or the preview.
 */
export const HAS_ADMIN = ACCOUNTS_OPEN || ADMIN_PREVIEW_ENABLED
