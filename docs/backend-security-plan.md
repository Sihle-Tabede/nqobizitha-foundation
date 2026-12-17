# Backend Security Readiness Plan

Status: In progress. `backend/` is the backend: it answers the accounts, nominations and audit-log parts of `docs/api-contract.md`, with the controls this plan asks for there (Argon2id, HttpOnly `SameSite` cookies with `__Host-` in production, CSRF tokens, session expiry and rotation, two-step sign-in for every staff role, encrypted authenticator secrets, generic sign-in errors, rate limits, an append-only audit log, `Cache-Control: no-store`). It is not live: builds keep accounts closed until `VITE_API_BASE_URL` is set, and everything in section 12 of the contract ("Before launch") still applies. Content publishing, voting and payments, contact messages and asking for help are not built. `npm run dev` uses the same API.

This plan describes controls required before any of the following become real operations:

- Member accounts and live sign-in.
- Awards nominations.
- Paid voting.
- Donations or payment processing.
- Volunteer or partner registration.
- Beneficiary or assistance intake.
- Public content publishing and award-result publication.

The current React frontend cannot provide these security boundaries. Browser storage, visible routes and client-side role checks are tamperable. Real security must be enforced by a protected backend on every request.

## 1. System and trust model

### Required services

A future production system should use:

1. A managed identity provider or an internally maintained identity service.
2. A server-side application API.
3. A relational database or equivalent transactional datastore.
4. Object storage for consented media, if private uploads are required.
5. A PCI-DSS-compliant hosted South African payment provider.
6. An email/SMS/OTP provider approved for South African delivery.
7. A restricted administration application.
8. Central logging, metrics and alerting.
9. Managed secrets and encrypted backups.

### Trust boundaries

The frontend browser is untrusted. Never treat localStorage, sessionStorage, React state, hidden fields, route checks or disabled buttons as authoritative.

The API must independently verify:

- Authentication.
- Authorization.
- Election state.
- Nomination state.
- Whether a vote counted, and the payment confirmation behind it.
- Nominee approval.
- Payment status.
- Input formats.
- Permission to read or change a record.
- Separation of duties.

### Recommended roles

| Role | Permitted responsibilities |
| --- | --- |
| Public viewer | Read approved public content. |
| Member | Manage their own account and use an authorized public service. |
| Volunteer applicant | Submit and manage only their own application. |
| Content editor | Prepare campaigns, gallery records or editorial content. |
| Awards officer | Prepare nominees and awards operational records. |
| Independent reviewer | Check the vote count against the payment records, and look into questions about it. |
| Results officer | Prepare or verify election results. |
| Approver | Publish independently approved content or results. |
| Administrator | Technical access; not automatically allowed to approve operational decisions. |
| Auditor | Read-only access to audit records. |

An editor must not approve their own publication. A results preparer must not approve the published result. Two-person approval is recommended for awards results, major campaign changes and public financial summaries.

## 2. Authentication and session security

### Managed identity

Use a managed identity provider or purpose-built account service before real sign-in is enabled. The website's sign-in pages are built for it (`docs/api-contract.md`), but builds keep accounts closed until `VITE_API_BASE_URL` points at a real API: until then the browser-only guest visit stays, labelled as a guest visit, and never uses production account language.

Recommended controls:

- MFA for every administrator and privileged reviewer.
- MFA or strong step-up verification for sensitive changes.
- Secure account recovery using out-of-band verification.
- Brute-force protection and account-lock or cooldown rules.
- Generic sign-in errors that do not reveal whether an account exists.
- Verified email and, only where appropriate, verified phone number.
- Secure device/session management.
- Session expiry and server-side revocation.
- Idle logout for privileged accounts.
- Login and account-change notifications.

If custom password authentication is used:

- Hash with Argon2id or an equivalent reviewed password KDF.
- Never store or log plaintext passwords.
- Require rotation after a recovery event or suspected compromise.
- Use breached-password or minimum-strength checks.
- Never share password values between systems.

### Cookies and tokens

- Use secure, HttpOnly, SameSite cookies for browser sessions.
- Do not store access tokens or personal details in localStorage.
- Keep access lifetimes short and rotate sessions after login or privilege change.
- Revoke sessions at logout and account security events.
- Bind sensitive actions to the current server-verified session.
- Reject bearer tokens from unapproved origins or audiences.
- Do not place secrets in `VITE_*` variables.

## 3. Server-side authorization

Every API endpoint must enforce authorization even if the UI hides it.

Required patterns:

- Deny by default.
- Check the authenticated identity.
- Check object ownership or assigned scope.
- Check role and permission.
- Check workflow state and approved status.
- Return 401 for unauthenticated actions and 403 for authenticated but unauthorized actions.
- Do not expose another user's record through predictable identifiers.
- Log authorization failures without logging secrets or unnecessary personal data.

Protected resources must include:

- Admin records.
- Nomination records.
- Vote records and the voting change log.
- Uploaded evidence.
- Award results.
- Payment and receipt records.
- Assistance requests.
- Campaign publishing drafts.
- Audit logs.

The frontend admin preview may remain for demonstration if it is build-gated, labelled and unable to access production data. It must never be treated as a user or access-control system. Its activity log is kept in the same browser storage, so anyone using the browser can change or clear it: it shows what the audit record in section 13 should contain, but it is not one.

## 4. API validation and data integrity

Mirror frontend rules on the server rather than relying on them for security.

Apply:

- Strict schema validation.
- Allow-lists for enum values and roles.
- Length, format and character limits.
- Parameterized database queries or a reviewed ORM.
- Canonical validation for email, phone and South African identifiers.
- Rejected unknown fields.
- Explicit numeric ranges and currency units.
- Server-generated identifiers.
- Idempotency keys for duplicate-sensitive operations.
- Transactional database updates.
- Optimistic or pessimistic concurrency for election and approval changes.
- Safe deletion or retention-preserving redaction where required.

Never trust:

- The client-provided role.
- The client-provided election state.
- The client-provided count or amount.
- A nomination or vote "submitted" flag.
- LocalStorage or uploaded metadata.
- A redirect URL without allow-list validation.
- A file extension instead of verified content type.

## 5. Awards nominations

Real nominations require:

- Verified and appropriately enrolled member account.
- Category and election-cycle validation.
- Approved nomination rules.
- Nominee consent for public recognition where applicable.
- Duplicate nomination policy.
- Independent eligibility and conflict-of-interest review.
- Audit record for created, edited, approved and rejected states.
- Privacy-minimized public nominee profile.
- Clear appeal and correction process.
- The ability to withdraw incorrect data.
- Retention and data-deletion schedule.

Nominee names and community stories must not become public until authorized publication approval. Supporting documents must remain private and access-controlled.

The current nomination preview can remain until:

- Nomination rules are officially approved.
- The foundation has a secure review process.
- Nominee consent and safeguarding rules are approved.
- Server-side record storage and audit trails exist.

## 6. Voter eligibility

Decided on 15 December 2026: voting is paid and **anyone can vote**, so there is no voter registration, no eligibility check and no identity document. The earlier plan, where people proved a link to uPhongolo to get one free vote per category, is no longer used.

Do not collect ID numbers, proof of address or other documents from voters. A phone number or email address is optional, used only for the receipt and for questions about a vote, and deleted 90 days after the results are final (to be confirmed).

If the foundation ever adds a free "community vote" again, this section has to be written afresh before it opens.

## 7. Voting integrity

Voting is a high-integrity service and must not rely on a frontend-only ballot. The full design, with what went wrong in 2026 and a launch checklist, is in `docs/voting-system.md`.

Required controls:

- Election and ballot configuration approved and locked before opening. A change after that needs a written reason, which is logged and published.
- Nominees independently reviewed and approved.
- A vote is counted only from the payment provider's verified confirmation, never from a slip, an email or a staff member's say-so.
- Nobody can add, change or remove a vote by hand. Refunds for a withdrawn nominee need two approvers.
- A unique reference code for every payment, which voters can check without seeing anyone else's details.
- No public way to change another person's vote, or to see who made it.
- Encrypted and access-controlled storage.
- Append-only or tamper-evident audit events.
- Transactional vote submission.
- Idempotency so retries do not create duplicate votes.
- Time-bound ballot opening and closing.
- Server-authoritative category and nominee records.
- Independent tally and result verification.
- Separation between ballot design, voting, tallying and approval roles.
- Published rules and a documented disputes/appeal process.
- Published results only after independent approval.
- The money received is checked against the votes counted every day and before results go out.
- A public list of every payment (reference code, time, nominee, votes, status; no personal details), with its SHA-256 fingerprint published the moment voting closes.

Never trust a browser category selection, nominee ID, amount or "vote complete" response. The server must check that voting is open, that the nominee and category exist, and that the amount matches the locked price, and it must count a vote only when the payment is confirmed.

Rate limiting and bot controls are required on starting payments and on checking codes. A CAPTCHA alternative or risk-based challenge should be used if proportionate and accessible.

## 8. Hosted payments

No card details or banking information should be handled by this website.

Use a PCI-DSS-compliant South African provider approved by the foundation, such as PayFast, Paystack or Yoco, using hosted checkout or official SDK flow.

Required controls:

- Foundation approval of the merchant account and beneficiary.
- Server-generated payment amount and destination.
- Transaction and campaign identifiers signed by the backend.
- Hosted redirect or approved widget only.
- Server verification of provider-signed webhooks.
- Idempotent webhook handling.
- Reconciliation of successful, failed and refunded payments.
- No secrets in frontend environment variables or source.
- Provider callback allow-list.
- Clear refund and cancellation policy.
- Confirmation receipts containing only necessary information.
- Section 18A receipts only after Section 18A status is confirmed.
- No false donation or tax-deductibility claim before confirmation.
- Clear copy stating whether online donations are available.

The R300,000 target, R100-R1,000 preview amounts and 370 km campaign description must not be presented as active fundraising facts until approved.

## 9. Volunteer and assistance intake

Volunteer applications may collect contact details, skills and availability. Assistance requests may involve substantially more sensitive information.

Before opening either service:

- Define lawful purpose and minimum fields.
- Obtain informed consent for the specific collection.
- Assign a named Information Officer and operational owner.
- Define safeguarding and conflict-of-interest procedures.
- Use private, authenticated submission channels.
- Restrict access by role and need-to-know.
- Encrypt data in transit and at rest.
- Use short-lived upload links and malware scanning if uploads are required.
- Redact or delete unnecessary information.
- Add retention and closure procedures.
- Document breach and escalation processes.

Assistance data should not be accepted until there is a tested private process. Public comments, social media inboxes and email must not be treated as secure case systems unless formally risk-assessed.

Immediate-risk guidance should remain separate from emergency services; the website should never imply emergency-response authority.

## 10. POPIA compliance

Legal review is required before production personal-data collection. The system owner must document for each field:

- Lawful purpose.
- Lawful basis.
- Necessity and proportionality.
- Collection method.
- Source of data.
- Consent status, where consent is used.
- Storage location.
- Retention period.
- Access roles.
- Sharing or cross-border transfer.
- Correction/deletion process.
- Breach owner and incident process.

Required operational controls:

- Privacy notice at collection.
- Purpose limitation.
- Data minimization.
- Consent records for images and marketing where applicable.
- Subject rights request process.
- Information Officer appointment.
- Processor agreements.
- Retention schedules and deletion workflow.
- Breach detection and notification planning.
- Children and vulnerable-person safeguarding.
- Documented image/participant consent, including guardian consent where required.
- Record of approved cross-border processor locations.
- Data Processing Impact Assessment if proposed processing is high-risk.

POPIA compliance is not established by a privacy page alone.

## 11. Media and consent management

Every gallery or participant image should have server data for:

- Source and photographer.
- Captured date.
- Event context.
- Usage-rights status.
- Publication approval.
- Subject consent status.
- Guardian consent for identifiable children.
- Special safeguarding restrictions.
- Alt-text approval.
- Retention or takedown status.

The frontend should hide items unless `consent === true` and the backend should independently enforce publication eligibility. A consent flag in browser JavaScript is not evidence or protection.

## 12. Admin publishing

Admin publishing should use a workflow:

1. Draft.
2. Editor review.
3. Fact/consent verification.
4. Operational approval.
5. Independent publication approval where required.
6. Published.
7. Corrected or withdrawn, with retained audit history.

Every publication action should record:

- Actor.
- Before/after values.
- Time.
- Role or permission used.
- Approval reference.
- Source or evidence link.
- Publication status.
- Reversal or correction reason.

The browser-only workspace may remain a local planning tool, but it must never write public content.

## 13. Logging and alerting

### Required security events

Log, with appropriate privacy controls:

- Login and logout.
- Failed login and MFA challenge.
- Account recovery.
- Role or permission change.
- Admin data change.
- Nomination state change.
- Voting rules locked, or unlocked with a reason.
- Vote submission and duplicate/rejection outcome.
- Election opening, closing or configuration change.
- Result preparation and approval.
- Payment initiation, webhook and reconciliation.
- Assistance record access or export.
- Validation failures.
- Authorization failures.
- Upload and malware result.
- Publication and correction.

### Logging requirements

- Exclude passwords, tokens, complete card details and unnecessary identity evidence.
- Use structured, tamper-resistant logs.
- Store a stable account or role ID, not unnecessary personal attributes.
- Set retention according to approved policy.
- Restrict and audit log access.
- Alert on repeated failures, unusual privilege use, result changes and webhook failures.
- Define alert owners and on-call/escalation process.
- Test log review and incident procedures.
- Do not display stack traces or internal errors to users.

## 14. Encryption and infrastructure

### Transport

- HTTPS with TLS 1.2 or newer.
- HSTS on the final domain after HTTPS verification.
- Restricted CORS.
- Secure DNS and domain ownership.
- Secure provider callback URLs.

### Data

- Encryption at rest for databases, backups and file storage.
- Customer-managed or managed encryption keys where justified.
- Secrets in a managed vault.
- No secrets in source, build output or frontend environment variables.
- Encrypted backups with restricted restore access.
- Backup retention and restore tests.
- Separate development, staging and production environments.

### Operations

- Least-privilege cloud roles.
- Patching and dependency process.
- Infrastructure as code.
- Deployment approvals.
- Automated security checks.
- Regular access review.
- Incident response runbooks.
- Penetration testing.
- Disaster recovery and recovery-time objectives.
- Supplier and payment-provider risk review.

## 15. Rate limiting and abuse controls

Apply server-side controls to:

- Authentication.
- Account recovery.
- Nomination submission.
- Vote code checks.
- Ballot submission.
- Voluntary sign-up.
- Assistance submission.
- Payment webhook endpoints.
- Public contact and reporting forms.
- Admin login and sensitive actions.

Use a combination of:

- IP and account limits.
- Device or session limits where appropriate.
- Risk-based challenges.
- Accessible CAPTCHA alternatives.
- Progressive delays.
- Monitoring and human review.

Do not expose a mechanism that allows automated enumeration or voter coercion.

## 16. Error handling and availability

Fail safely:

- Unknown election status means "not open".
- Unknown nominee or voter status means no action.
- Unknown payment status means pending or retry through the provider, never assumed success.
- Storage or database failure means no success-shaped fallback.
- Authorization failure means deny.
- Duplicate submission means return the original safe outcome where possible.
- Service outage means preserve data and provide a non-sensitive status.

Public error messages should be concise and not expose:

- Stack traces.
- Internal records.
- Query details.
- Infrastructure names.
- Identity existence.
- Hidden route or role information.

## 17. Testing and verification before launch

### Security testing

- Threat model review.
- Authentication and MFA tests.
- Role and object-level authorization tests.
- Session expiry and revocation tests.
- Nomination validation tests.
- Vote status tests: counted only after a confirmed payment; failed, late and reversed payments.
- Vote uniqueness and retry tests.
- Payment signature and replay tests.
- File upload malware and type tests.
- Storage and data retention tests.
- CSRF and CORS tests.
- CSP and browser-header verification.
- Dependency and supply-chain checks.
- Penetration test by an independent provider.
- Secret scanning.

### Privacy and accessibility testing

- POPIA/privacy impact assessment.
- Data inventory and field mapping.
- Subject rights process test.
- Consent and deletion test.
- Retention policy test.
- WCAG 2.2 AA audit.
- Screen reader and keyboard test.
- Mobile low-bandwidth test.
- English/isiZulu language handling test.

### Operational testing

- Payment reconciliation in test mode.
- Refund and failed-payment flow.
- Election opening and closing.
- Result preparation and independent approval.
- Incident response exercise.
- Backup restore test.
- Alert and escalation test.
- Admin account removal test.

## 18. Pre-launch checklist

Real launch is blocked until all of the following are documented and approved:

- Foundation mission, governance and legal status confirmed.
- NPO/PBO/Section 18A status verified.
- Campaign facts and approved fundraising purpose confirmed.
- Award rules, dates and category records approved.
- 2024 and 2026 award records independently verified.
- Image rights and identifiable-person consent verified.
- Production domain and public contacts approved.
- Privacy notice and Information Officer published.
- Safeguarding and complaints processes published.
- Authentication and MFA service commissioned.
- Backend roles and separation of duties tested.
- Nomination and voting workflows independently reviewed.
- Hosted payment provider agreement and merchant verification complete.
- Payment reconciliation and receipt process tested.
- Assistance intake data minimization and safeguarding approved.
- Logging and alerting operational.
- Backup and incident response plans tested.
- Penetration test and remediation complete.
- Accessibility audit complete.
- Lighthouse and mobile performance targets measured.
- Server and frontend deployment checks passing.

## 19. Launch sequence

The safest sequence is:

1. Public content and approved information.
2. Governance and transparency information.
3. Volunteer information and public contact channels.
4. Verified nomination workflow.
5. Paid voting tested from start to finish in the payment provider’s test mode.
6. Independently audited voting.
7. Donations through hosted checkout.
8. Private assistance intake.
9. Backend publication and admin platform.

No production sequence should imply that a feature is live before it passes the applicable controls and approval gate.
