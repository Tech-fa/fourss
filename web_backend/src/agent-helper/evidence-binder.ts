/**
 * How the connected agent uses the per-clause evidence binder.
 * Keep in sync with web_dashboard/src/agent/evidence-binder.ts.
 */
export const EVIDENCE_BINDER_GUIDE = `Evidence binder (per-clause audit pack).

Call api_access first. Use the Evidence Binder tag in the OpenAPI document. Permissions are evidence_binder read and update through teams.

Open /check/evidence-binder. Choose the standard version (for example ISO 45001:2018). The table lists every clause with owner, controlling document count, record count, latest record date, last internal audit result, open non-conformities when wired, stale flag, and crosswalk candidate count.

Filters: staleOnly shows clauses with no dated non-document evidence in the configured window (default 12 months). withoutOwner shows clauses with no owner.

Clause drawer: GET /evidence/binder/clauses/:clauseId lists controlling documents, records newest first, owner, audit result, open NCs, candidates from crosswalked clauses, and stale state. Accept candidate: POST /evidence/binder/clauses/:clauseId/candidates/:linkId/accept. Dismiss: POST .../dismiss with optional note. Set owner: PUT /evidence/binder/clauses/:clauseId/owner { userId }.

Settings: GET and PUT /evidence/binder/settings { staleMonths } (1–60).

Use set_fields and select_option on the open binder page. The user saves owners, accepts or dismisses candidates, and changes stale months in the UI; do not submit those actions yourself.`;