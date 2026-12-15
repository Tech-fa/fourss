---
name: fourss
description: Fourss OH&S (ISO 45001 / COR) document and audit platform. Nest API, Vue dashboard, MySQL migrations. Read before changing code.
---

# Fourss

Fourss is a NestJS 11 API (`web_backend`, TypeORM on MySQL 8.4) and Vue 3 dashboard (`web_dashboard`, en/fr/ar). One organization per deployment; permissions scope data through flat **teams** (`request.user.teamIds`).

## Layout

| Area | Path |
|------|------|
| Backend modules | `web_backend/src/<module>/` |
| Migrations | `web_backend/src/migrations/` |
| Dashboard modules | `web_dashboard/src/components/<module>/` |
| Locales | `web_dashboard/src/locales/{en,fr,ar}.json` |
| OH&S spec | `docs/ohs-spec.md` |

## Audit checklist clauses and finding grades (WI-2022)

- **Schema:** `checklist_question_clauses`, `audit_finding_grades`, `audit_findings.grade_id` / `clause_id` / `legal_reference` / `objective_evidence`; classification includes `POSITIVE_PRACTICE`.
- **Backend:** `web_backend/src/audit/checklist-reference.ts` (parser + converter), `audit-checklist-clauses.service.ts`, `audit-finding-grade.service.ts`, migration `1795000000002-audit-clause-links-grades.ts`; `POST /audits/checklist-definitions/convert-references`; CRUD `GET|POST|PUT|DELETE /audits/finding-grades`; `GET /standards/clauses/search?q=` for dashboard pickers; finding list/detail include `grade` and `clause`.
- **Dashboard:** `question-modal.vue` clause multi-select, `ChecklistSection.vue` chips, settings tab 5 `finding-grades.vue` (`/check/audits/settings?tab=5`), `add-audit-finding.vue` grade/citation fields, `audit-all-findings.vue` grade filter, `audit-report-generated.vue` grade column; shared label helper `web_dashboard/src/util/audit-grades.ts`.
- **Agent helper:** `AUDIT_PROGRAM_GUIDE` documents `clauseIds`, `gradeId`, `clauseId`; `task_guide` matches clause-link intents.
- **Verification:** `docs/verification/WI-2022.md`.

## Standards library (WI-2003)

- **Data model:** `standards` (extended), `standard_versions`, `clauses`, `clause_scoring`, `clause_documented_information`, `clause_applicability`; implementations link via `standard_version_id` and `documented_information_id`.
- **Backend:** `web_backend/src/standards/` — `ClauseService`, `ClauseTreeImporter`, `LibraryController`, `StandardsCatalogService`. Import JSON format in `clause-tree.schema.ts`. Public clause output must use `ClauseService.toPublicClause` (strips `licensedText`).
- **Dashboard:** `/plan/standards/library` and `/plan/standards/library/:versionId` — `ClauseTree.vue`, clause drawer, import and applicability dialogs. Permission subject `standard_library` for import/applicability/licensed text; `standards:read` for trees.
- **Legacy migration:** frozen JSON `web_backend/src/migrations/data/1795000000001-legacy-standards.json`; titles helper `web_backend/src/standards/seed/legacy-clause-titles.ts`.
- **Agent helper:** `STANDARDS_LIBRARY_GUIDE` in `web_backend/src/agent-helper/standards-library.ts` and `web_dashboard/src/agent/standards-library.ts`.

## Agent helper (MCP)

- Dashboard boot always starts the helper session (`web_dashboard/src/agent/helper-client.ts` → `bootAgentHelper`). There is no nav toggle and no `sessionStorage` opt-in.
- Broker ownership is **last tab wins**: a new dashboard tab preempts the previous waiter (`helper-broker.ts` `claim`); the client retries on any stray `409` from `/wait` instead of going unavailable.
- Buho sets `window.__buhoHost`; connected MCP is advertised on `window.__buhoOffer` for the shell.
- Nav entry opens `AgentHelperDialog` (`web_dashboard/src/components/agent/`) with MCP URL copy + full handoff text.
- Backend broker: `web_backend/src/agent-helper/`. Dashboard handoff copy must stay in sync with `web_dashboard/src/agent/confirmation.ts` (`helper-broker.spec.ts` on both sides).

## Commands (ticket runner `--test-cmd`)

| What | Command |
|------|---------|
| Agent helper gate | `php tests/run.php` (needs `npm ci` in both apps first) |
| Backend tests | `cd web_backend && npm test` |
| Backend coverage | `cd web_backend && npm run test:cov` |
| Dashboard unit tests | `cd web_dashboard && npm run test:unit run` |
| Dashboard build | `cd web_dashboard && npm run build` |
| Full WI gate | `cd web_backend && npm test && cd ../web_dashboard && npm run test:unit run && npm run build` |

After every ticket, run the full WI gate above (or at minimum backend `npm test` plus dashboard `npm run test:unit run` and `npm run build`). For DI or bootstrap bugs, also start `cd web_backend && npm run start:dev` and confirm Nest boots without dependency errors; start `cd web_dashboard && npm run dev` and confirm the Vite app loads.

## Sites, job roles and deadlines (WI-2002)

- **Backend:** `web_backend/src/sites/` (`SitesService.assertSiteLink`, `timeZoneOf`), `web_backend/src/job-roles/`, migration `1794498890068-sites-and-job-roles.ts`. APIs `/sites`, `/sites/options`, `/sites/:id/areas`, `/job-roles`, `PUT /users/:id/organization`.
- **Deadline helper:** All regulatory and business deadlines must use `web_backend/src/util/deadline.ts` (`addBusinessDays`, `addHours`, Ontario holidays). Backend zone math uses `@date-fns/tz`; default zone `America/Toronto`.
- **Users:** `primary_site_id`, `manager_id`, `user_job_roles`; risk assessments optional `site_id` / `site_area_id`.
- **Dashboard:** `/admin/sites`, `/admin/job-roles`; shared `SiteAreaSelect.vue`, `util/site-time.ts`, `SiteDate.vue`. Agent procedure `ORGANIZATION_SETUP_GUIDE` (`organization.ts` backend + dashboard).

## Risk and hazards (WI-2001)

- **Backend:** `web_backend/src/risk/`, `web_backend/src/hazard/`. API base paths `/risks` and `/hazards`.
- **Score:** `PUT .../risks/:riskId/rpn` with `{ type: 'initial' \| 'residual', scaleIds: uuid[] }`; computed in `web_backend/src/risk/score.ts`.
- **Actions:** `immediate_actions.risk_id` and `parentType: 'risk'`; NC actions unchanged.
- **Review:** `risk_assessments.next_review_date`; reminder source `risk_assessment`.
- **Dashboard:** `/plan/risk-management`, `/plan/hazards` — routes in `risks/routes.ts` and `hazards/routes.ts`.

4es multi-tenant/process/site links are **not** ported; assessments use required `team_id`.

## Rules

- New endpoints: `@hasPermission` and entries in `web_backend/src/permissions/permissions.ts`.
- Schema: TypeORM migrations with working `down`; no `synchronize`.
- History: `@TrackChanges` on entities that users edit through the API.
- Agent helper: agents must not submit forms; user confirms in the UI (`submit_form` refusal).

## Gotchas

- `helper-broker.spec.ts` resolves `web_backend` via `webBackendRoot()` (supports `fourss/`, `WI-2001/`, or repo root layouts).
- `tests/run.php` runs scoped agent-helper Vitest and Jest suites only.
- `RiskService` uses `ImmediateActionCommonService`; register it in `risk.module.ts` with `TypeOrmModule.forFeature` for `ImmediateAction`, `ImmediateActionEvidence`, and `ImmediateActionComment` (same pattern as `non-conformity.module.ts`).
- Risk assessment list filters: dashboard uses `getOrgUnits` → `POST permissions/teams/user` (not 4es `permissions/org-unit/user`) and passes `team=` for org-unit filtering (`web_dashboard/src/components/risks/main.vue`).
- TypeORM `orderBy` on query builders must use entity property names (e.g. `a.createdAt`), not SQL column names (`a.created_at`), or `getMany()` can throw when combining order-by with joined selects.
- Ported risk views still call `resolveProcessId`; fourss returns stub `fourss` so settings/add hrefs resolve to `/plan/risk-management/...` (not the list path).

## Changelog

- WI-2022: Clause links on checklist questions, configurable finding grades, citation validation on nonconformities, clause search API, and audit dashboard/settings UI with tests.
- WI-2003: Versioned standards clause model in MySQL, legacy config migrated to data, standards library UI, applicability and private licensed text, `ClauseService`/`ClauseTreeImporter`.
- WI-2001: Ported 4es risk assessment and hazard modules to fourss teams, API-computed scores, immediate actions on risks, migrations, dashboard routes, and tests.
- FS-2: Agent helper MCP always on in browser and Buho; removed nav toggle; dialog adds MCP URL copy; updated handoff messages.
- FS-3: Registered `ImmediateActionCommonService` in `RiskModule`; skill documents post-ticket backend/dashboard verification.
- FS-4: Risk assessment list uses fourss team filter API and `team` query param; list API joins `createdBy` and accepts `organizationUnit` as a team alias.
- FS-5: Risk assessment and risk list queries order by `createdAt` property paths so TypeORM list pagination does not crash.
- FS-6: Agent helper last-tab-wins ownership (no 409 on reload/second tab); `resolveProcessId` stub fixes risk settings and add-assessment buttons on `/plan/risk-management`.
- WI-2002: Sites, areas, job roles, user organization fields, risk assessment site/area links, Ontario business-day deadline helper, and admin dashboard modules with site-local date display.