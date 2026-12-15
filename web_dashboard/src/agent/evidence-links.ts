/**
 * How the connected agent manages clause evidence links.
 * The same text lives in web_backend/src/agent-helper/evidence-links.ts.
 * helper-broker.spec.ts fails if the two copies drift.
 */
export const EVIDENCE_LINKS_GUIDE = `Evidence links (clause filing).

Records such as documents, audits, findings, risk assessments, non-conformities and files can be linked to ISO 45001 and COR clauses with an optional note. Default mapping rules create links when new records are created; administrators manage rules under Admin > Evidence rules.

Call api_access first. Use the Evidence tag in the OpenAPI document.

List record types: GET /evidence/record-types (evidence_links:read).
List links for a record: GET /evidence/links?recordType=&recordId= (evidence_links:read plus read access to the record).
List records for a clause: GET /evidence/links?clauseId= (evidence_links:read; results are team-scoped).
Create links: POST /evidence/links { recordType, recordId, recordVersionId?, clauseIds[], note? } (evidence_links:create). Do not send source in the body.
Update note: PUT /evidence/links/:id { note }.
Pin a document link: PUT /evidence/links/:id/pin { recordVersionId | null }.
Delete link: DELETE /evidence/links/:id.

Rules: GET/POST /evidence/rules, PUT /evidence/rules/:id { enabled }, DELETE /evidence/rules/:id, POST /evidence/rules/:id/apply (evidence_rules permissions).

On document detail, audit, finding, risk assessment and non-conformity screens the Clauses panel uses these endpoints. The user adds or removes links in the UI; do not submit those forms. Use set_fields on the clause picker only when the user asked and the page is open.`