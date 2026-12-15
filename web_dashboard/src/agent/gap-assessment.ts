/**
 * How the connected agent runs a gap assessment.
 * The same text lives in web_dashboard/src/agent/gap-assessment.ts.
 * helper-broker.spec.ts fails if the two copies drift.
 */
export const GAP_ASSESSMENT_GUIDE = `Running a gap assessment.

Ask the user for every fact this assessment needs. Do not invent scores, evidence, interviewees, gap fields, teams, sites, templates, or people.

Call api_access first. Reuse teams, templates, scales, and users when a GET already returns them.

When the fields are already on the open page, set them with set_fields and select_option, then stop. The user clicks Create gap assessment, Save on an item, or Complete assessment.

The list is /check/gap-assessments. Start one at /check/gap-assessments/add. Work an assessment at /check/gap-assessments/:id. Templates are /check/gap-assessments/templates. Custom scales are /check/gap-assessments/scales.

Teams. POST /permissions/teams/user with subject gap_assessments. When that list has one team, use it and do not ask. teamId is that team's id.

Templates. GET /gap-assessments/templates. Only published templates can start an assessment. POST /gap-assessments with templateId, title, teamId, leadAssessorId, and optional siteId.

Scoring. PUT /gap-assessments/items/:itemId with documentedLevelId and implementedLevelId when the template is two-part, or documentedLevelId only for single-part. Not applicable on documented requires notApplicableJustification and forces implemented to the same not-applicable level.

Evidence. POST /gap-assessments/items/:itemId/evidence with either a registered record link (recordType and recordId) or one uploaded file, never both. recordType must exist in EvidenceRecordRegistry.

Interviewees. PUT /gap-assessments/items/:itemId/interviewees with interviewees rows. Each row needs jobRoleId or roleText and an optional count.

Gap items. When is_gap is true, fill gapDescription, recommendedAction, ownerId, priority (high, medium, low), and targetDate (Unix ms) before completion.

Completion. PUT /gap-assessments/:id/complete only when every item is scored and every gap item has all gap fields. Completed assessments are read-only.`