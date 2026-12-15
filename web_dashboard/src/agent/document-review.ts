/**
 * Document control and periodic review.
 * Keep in sync with the other copy (helper-broker.spec.ts).
 */
export const DOCUMENT_REVIEW_GUIDE = `Document control and periodic review (ISO 45001 documented information).

Each controlled document has review frequency (months, default 12), an owner, an optional owning site, and optional OHSA policy flag (ohs_policy, workplace_violence_policy, workplace_harassment_policy). Next review date is computed from the last review or publish date; review status is overdue, due soon (within 30 days), current, in revision (open change request), or not scheduled.

Call api_access first. Use the Documents tag in the OpenAPI document.

Document metadata: GET/PUT /documents/:id with reviewFrequencyMonths, ownerId, siteId, ohsaPolicy.
Periodic review: POST /documents/:id/reviews { outcome: no_change|revise, comment, reason when revise }; GET /documents/:id/reviews for history. Outcome revise opens a change request; no_change advances lastReviewedAt and nextReviewDate.
Review report: GET /documents/review-report?siteId=&ownerId=&teamId=&ohsaOnly= — buckets overdue, 0–30, 31–60, 61–90, 91–180 days with counts by owner and site.
OHSA policy status: GET /documents/ohsa-policies — one row per required policy kind.

Dashboard: list /plan/documents (filters reviewStatus, ownerId, siteId); detail /plan/documents/:id with Record periodic review and review history; report /plan/documents/review-report. Do not submit forms unless the user asked; they confirm saves in the UI.`;