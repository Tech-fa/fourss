/**
 * How the connected agent builds and publishes an inspection template.
 * The same text lives in web_dashboard/src/agent/inspection-template.ts.
 * helper-broker.spec.ts fails if the two copies drift.
 */
export const INSPECTION_TEMPLATE_GUIDE = `Building and publishing an inspection template.

Ask the user for every fact this template needs. Do not invent sections, items, sites, equipment types, clauses or hazard types.

Call api_access first. Reuse equipment types, hazard types, sites and clauses when a GET already returns them.

When the fields are already on the open page, set them with set_fields and select_option, then stop. The user saves, publishes and confirms in the UI.

The template list is /check/inspections/templates. Open a template at /check/inspections/templates/:id. Edit the draft in the builder at /check/inspections/templates/:id/builder. Equipment types settings tab is /check/inspections/settings.

Templates. GET /inspections/templates lists starters and custom templates. GET /inspections/templates/:id returns draft and published snapshots. POST /inspections/templates creates a template with draft version 1.

Draft workflow. POST /inspections/templates/:id/draft copies the published version into a new draft (only one draft allowed). PUT /inspections/templates/:id/draft replaces all sections and items with ordered payloads; sort orders must start at 0 with no gaps. Number items need min <= max; photo and signature items cannot have min or max.

Publishing. POST /inspections/templates/:id/draft/publish requires at least one item; the previous published version becomes retired. POST /inspections/templates/:id/retire retires the current published version without a replacement.

Links. PUT /inspections/templates/:id/links with sites (siteId and optional siteAreaId), equipmentTypeIds and clauseIds. No site rows means all sites.

Equipment types. CRUD under /inspections/equipment-types.

Legal requirements on items use record type inspection_template_item with the legal register API; links copy forward when a new draft is started from published.`;