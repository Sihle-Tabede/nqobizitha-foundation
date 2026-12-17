/*
 * Who may do what. Every account is a member; staff accounts hold one or more of the staff
 * roles too (docs/backend-security-plan.md, section 1). Staff accounts are only ever made by
 * an administrator, never by signing up.
 *
 * The website uses these rules to decide what to show. That is not protection: the server
 * checks the same rules on every request (docs/api-contract.md).
 */

export const STAFF_ROLES = Object.freeze([
  'content_editor',
  'awards_officer',
  'independent_reviewer',
  'results_officer',
  'approver',
  'administrator',
  'auditor',
])

export const roleLabels = Object.freeze({
  member: 'Member',
  content_editor: 'Content editor',
  awards_officer: 'Awards officer',
  independent_reviewer: 'Independent reviewer',
  results_officer: 'Results officer',
  approver: 'Approver',
  administrator: 'Administrator',
  auditor: 'Auditor',
})

const website = ['content_editor', 'approver', 'administrator']
const awards = ['awards_officer', 'approver', 'administrator']

// The sections of the admin workspace each role can open.
const sectionAccess = {
  overview: STAFF_ROLES,
  events: website,
  campaigns: website,
  programmes: website,
  gallery: website,
  reflections: website,
  foundation: website,
  categories: awards,
  awards,
  elections: [...awards, 'results_officer', 'independent_reviewer', 'auditor'],
  activity: ['administrator', 'approver', 'auditor'],
  settings: STAFF_ROLES,
}

const rolesOf = user => (Array.isArray(user?.roles) ? user.roles : [])

export const isStaff = user => rolesOf(user).some(role => STAFF_ROLES.includes(role))

export const canOpenSection = (user, section) =>
  rolesOf(user).some(role => sectionAccess[section]?.includes(role))

/** The staff roles someone holds, in words, for their account page. */
export const staffRoleNames = user =>
  rolesOf(user)
    .filter(role => STAFF_ROLES.includes(role))
    .map(role => roleLabels[role])
