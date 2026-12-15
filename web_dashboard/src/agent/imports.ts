/**
 * CSV organization import procedure. Same text in web_backend/src/agent-helper/imports.ts.
 * helper-broker.spec.ts fails if the two copies drift.
 */
export const IMPORT_GUIDE = `CSV organization imports (sites, site areas, job roles, people).

Open /admin/imports. Choose a kind from the dropdown, then download the CSV template. Required columns are marked with * in the column list on the page. Dates use YYYY-MM-DD in the site time zone. Booleans accept yes, no, true, false, 1, or 0. Job roles on a people row are semicolon-separated names. Sites and primary sites match by code or by case-insensitive name.

Upload a UTF-8 CSV (comma or semicolon delimiter) with the file control. The preview table lists every row. Rows with problems are shown first; each problem is one line with row number, column, and message. Fix the spreadsheet and upload again until error count is zero.

The Commit button stays disabled while any row has errors. Only the signed-in administrator clicks Commit to save all rows in one transaction, or Discard to cancel the preview. Do not click Commit for the user.

Recommended order: sites, then site_areas, then job_roles, then people. People rows may set manager_email to another row in the same file.

API (api_access): GET /imports/kinds, GET /imports/:kind/template, POST /imports/:kind/preview (multipart field file, max 5 MB, max 2000 rows), GET /imports/batches/:id, POST /imports/batches/:id/commit, DELETE /imports/batches/:id. Needs imports:read and imports:create plus the kind permission (for example sites:create and sites:update for sites).`