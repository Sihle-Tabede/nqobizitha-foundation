/*
 * The staff roles (docs/backend-security-plan.md, section 1). The website (frontend/) and the
 * API (backend/) both import this list. Every account is a member too.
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

export const isStaffRole = role => STAFF_ROLES.includes(role)
