/**
 * Crosswalks, standard version transitions, and COR ISO equivalency.
 * The same text lives in web_dashboard/src/agent/standard-transition.ts.
 * helper-broker.spec.ts fails if the two copies drift.
 */
export const STANDARD_TRANSITION_GUIDE = `Standard crosswalks and version transitions.

Map COR 2020 elements and questions to ISO 45001 clauses on /plan/standards/crosswalks. The COR 2020 to ISO 45001:2018 element crosswalk is seeded. Import question-level mappings with POST /standards/cor-2020/questions/import or import clause crosswalks with POST /standards/crosswalks/import (multipart CSV with sourceVersionId, targetVersionId, file).

Call api_access first. Use the Standards crosswalks tag. GET /standards/crosswalks?sourceVersionId=&targetVersionId= lists mappings. POST /standards/crosswalks creates one mapping. PUT and DELETE /standards/crosswalks/:id maintain mappings.

When a new version of the same standard is loaded, open /plan/standards/transitions. GET /standards/versions/:toVersionId/transition?fromVersionId= is the transition report. Export it with GET .../transition/export?format=xlsx. POST /standards/transitions creates a transition plan. Open /plan/standards/transitions/:id. Bulk remap renumbered items with POST /standards/transitions/:id/bulk-remap. Remap or dismiss individual items on that page; the user confirms actions.

COR ISO 45001 equivalency documents are on /plan/standards/cor-equivalency. GET /standards/cor-equivalency shows certificate and certification body report status. POST /standards/cor-equivalency/documents records a document link.

Do not submit forms. Open each page, describe_page, set_fields and select_option, then let the user click save or confirm.`