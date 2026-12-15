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

COR 2020 questions are not shipped in the product. The customer downloads GET /standards/cor-2020/questions/template (standards:read) for an XLSX with the question columns and element point totals, fills it from their licensed IHSA audit tool, and uploads POST /standards/cor-2020/questions/import (standard_library:create) as CSV or XLSX. The API validates every row and that element totals reach 554 points before writing. Question wording is stored in licensed_text on each clause. Never upload a COR question file for the user; explain the steps and let them choose the file in the dashboard dialog on the COR 2020 version page.

Applicability PUT /standards/clauses/:id/applicability with { applicable, justification? }. When applicable is false, justification must be at least 10 characters. Needs standard_library:update.

Licensed text PUT /standards/clauses/:id/licensed-text with { licensedText }. Needs standard_library:update. Never copy licensed text into shares, packs, or checklist questions.

Mark a version current with PUT /standards/versions/:versionId/current. Needs standard_library:update.

The open dashboard paths are /plan/standards/library and /plan/standards/library/:versionId. The user saves applicability, licensed text, and imports in the UI. Do not submit those forms; set fields when the page is open, then stop.`