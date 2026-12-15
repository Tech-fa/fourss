/**
 * Legal register procedures for the connected agent.
 * Keep in sync with the other copy (helper-broker.spec.ts).
 */
export const LEGAL_REGISTER_GUIDE = `Legal register (instruments and requirements).

Organization-wide instruments (acts, regulations, permits, etc.) hold team-scoped requirements: section, customer plain-language summary (never statute text), topic, applicability, sites, job roles, owner, and links to hazards, documents, risk assessments, and risks.

Workflow: create the instrument first, then add requirements under it, set applicability (with rationale when partly or not applicable), then link operational records from each requirement's Links tab or from the legal panel on hazard, document, and risk assessment pages.

Ontario starter pack (on demand, not for every deployment): an administrator opens Legal register settings → Packs tab → Load Ontario starter pack, selects industrial establishments (Reg. 851) and/or construction projects (O. Reg. 213/91), and confirms. Loaded rows are pending until reviewed. Open Pack review (/plan/legal-register/pack-review) to edit the summary if needed and accept (with applicability, owner, team, sites) or reject with a reason row by row. Reloading the pack only inserts missing rows by pack_key; existing rows are never overwritten.

Call api_access first. Use the Legal register tag in the OpenAPI document.

Instruments (legal_instruments): GET/POST /legal/instruments, GET/PUT/DELETE /legal/instruments/:id.
Requirements (legal_requirements): GET/POST /legal/requirements with filters, GET/PUT/DELETE /legal/requirements/:id; GET /legal/requirements/pending; POST /legal/requirements/:id/accept, /reject, /return-to-pending; GET/PUT /legal/requirements/:id/links; GET /legal/requirements/by-record?recordType=&recordId=.
Packs (legal_packs): GET /legal/packs, POST /legal/packs/ontario/load { sectors: ['industrial'|'construction'] }.
Topics (legal_topics, admin settings): GET/POST /legal/topics, PUT/DELETE /legal/topics/:id.
Link types: GET /legal/link-types.

Dashboard routes under /plan/legal-register. Settings: /plan/legal-register/settings (Topics and Packs tabs). Pack review: /plan/legal-register/pack-review. Do not submit forms unless the user asked; they confirm saves in the UI.`;