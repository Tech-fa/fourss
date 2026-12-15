/**
 * How the connected agent manages the standards library.
 * The same text lives in web_backend/src/agent-helper/standards-library.ts.
 * helper-broker.spec.ts fails if the two copies drift.
 */
export const STANDARDS_LIBRARY_GUIDE = `Standards library.

The standards library holds each standard, its versions, and the clause tree. Import a new standard or version from a JSON file without a code change. Mark clauses not applicable with a justification. Paste licensed clause text into the private field on a clause; it is never included in shares or exports.

Call api_access first. Look up the Standards tag in the OpenAPI document, then call that operation with the authorization header.

Read GET /standards/library to list standards and versions. Read GET /standards/versions/:versionId/clauses for the tree. Read GET /standards/clauses/:id for one clause, including licensed text when you have standards:read.

Import POST /standards/import with the JSON body described in the API (standard, version, clauses). Import needs standard_library:create. Re-importing the same file updates changed rows and reports missingInFile for clauses that exist in the database but not in the file; nothing is deleted.

Applicability PUT /standards/clauses/:id/applicability with { applicable, justification? }. When applicable is false, justification must be at least 10 characters. Needs standard_library:update.

Licensed text PUT /standards/clauses/:id/licensed-text with { licensedText }. Needs standard_library:update. Never copy licensed text into shares, packs, or checklist questions.

Mark a version current with PUT /standards/versions/:versionId/current. Needs standard_library:update.

The open dashboard paths are /plan/standards/library and /plan/standards/library/:versionId. The user saves applicability, licensed text, and imports in the UI. Do not submit those forms; set fields when the page is open, then stop.`