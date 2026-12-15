/**
 * Legal register procedures for the connected agent.
 * Keep in sync with the other copy (helper-broker.spec.ts).
 */
export const LEGAL_REGISTER_GUIDE = `Legal register (instruments and requirements).

Organization-wide instruments (acts, regulations, permits, etc.) hold team-scoped requirements: section, customer plain-language summary (never statute text), topic, applicability, sites, job roles, owner, and links to hazards, documents, risk assessments, and risks.

Workflow: create the instrument first, then add requirements under it, set applicability (with rationale when partly or not applicable), then link operational records from each requirement's Links tab or from the legal panel on hazard, document, and risk assessment pages.

Call api_access first. Use the Legal register tag in the OpenAPI document.

Instruments (legal_instruments): GET/POST /legal/instruments, GET/PUT/DELETE /legal/instruments/:id.
Requirements (legal_requirements): GET/POST /legal/requirements with filters, GET/PUT/DELETE /legal/requirements/:id; GET/PUT /legal/requirements/:id/links; GET /legal/requirements/by-record?recordType=&recordId=.
Topics (legal_topics, admin settings): GET/POST /legal/topics, PUT/DELETE /legal/topics/:id.
Link types: GET /legal/link-types.

Dashboard routes under /plan/legal-register. Do not submit forms unless the user asked; they confirm saves in the UI.`;