/**
 * Context of the organization (ISO 45001 clauses 4.1–4.3).
 * Keep in sync with web_backend/src/agent-helper/context-register.ts.
 */
export const CONTEXT_REGISTER_GUIDE = `Context of the organization (profile, scope, issues, interested parties).

Organization profile: GET/PUT /organization/profile (organization_profile:read|update). Certification-body fields plus active sites from /sites (read-only on profile).

OH&S scope: GET/PUT /organization/scope (ohs_scope:read|update). Scope statement, activities, boundaries, exclusions with justification (≥10 chars), site ids, optional documentId. Saving links scope to clause 4.3 and the document when set.

Context issues: CRUD /context/issues plus GET /context/issues/export?format=xlsx (issues permissions). Team-scoped. One climate_change_determination per deployment.

Interested parties: CRUD /context/interested-parties plus export (interested_parties permissions). Team-scoped with owner and review date.

Evidence types context_issue (4.1), interested_party (4.2), ohs_scope (4.3). Reminder sources context_issue and interested_party use review_date, owner and creator, status active.

Risk assessments accept issueId and interestedPartyId on the same team with read access to issues and interested parties.`