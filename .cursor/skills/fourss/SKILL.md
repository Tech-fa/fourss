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

## Audit programme coverage and risk-based planning (WI-2024)

- **Backend:** `audit-coverage.service.ts`, `coverage.ts`, planning signals in `audit/planning/`; `GET /audits/programs/:id/coverage?standardVersionId=`, `GET|POST .../frequency-suggestions` and `.../frequency-decisions`; migration `1795000000101-audit-coverage-planning.ts`.
- **Dashboard:** `program-details.vue` tabs (schedule, coverage, planning) with `?tab=coverage|planning`; `program-coverage.vue`, `program-planning.vue`, `program-planning-decision-dialog.vue`; API helpers in `components/audit/endpoints.ts`; schedule/site/clause fields on `add-audit-program-form.vue`, `audit-program-amendment-modal.vue`, `schedule-audit-instance.vue`.

## Audit plan, sampling, lifecycle and issued report (WI-2023)

- **Migration:** `1795000000100-audit-plan-report.ts` — plan columns on `audit_instances` and `audit_programs`, sampling on `audit_checklist_responses`, issue fields on `audit_reports`, link tables for auditees/worker reps and `audit_report_recipients`; statuses `POSTPONED`, `REPORT_ISSUED`, `FOLLOW_UP`, `CLOSED`.
- **Backend:** `audit-status.ts` (D4 transitions), `audit-sampling.ts`, `audit-report.builder.ts` + `templates/audit-report.template.ts`; `GET /audits/instances/:id/report/preview`, `POST .../report/issue`; `changeAuditInstanceStatus` accepts reason and postpone dates; errors `AUDIT_095`–`AUDIT_109`. Evidence type `audit_report` (`EVIDENCE_RECORD_AUDIT_REPORT`). Permissions `generate_report`, `preview_report`, `issue_report` on `audit_instances`.
- **Dashboard:** plan fields on `schedule-audit-instance.vue` and programme consultation on `add-audit-program-form.vue`; `audit-report-generated.vue` uses server PDF preview/issue (no html2canvas for reports); helpers in `components/audit/endpoints.ts`.
- **Verification:** `docs/verification/WI-2023.md`.

## Audit checklist clauses and finding grades (WI-2022)

- **Schema:** `checklist_question_clauses`, `audit_finding_grades`, `audit_findings.grade_id` / `clause_id` / `legal_reference` / `objective_evidence`; classification includes `POSITIVE_PRACTICE`.
- **Backend:** `web_backend/src/audit/checklist-reference.ts` (parser + converter), `audit-checklist-clauses.service.ts`, `audit-finding-grade.service.ts`, migration `1795000000002-audit-clause-links-grades.ts`; `POST /audits/checklist-definitions/convert-references`; CRUD `GET|POST|PUT|DELETE /audits/finding-grades`; `GET /standards/clauses/search?q=` for dashboard pickers; finding list/detail include `grade` and `clause`.
- **Dashboard:** `question-modal.vue` clause multi-select, `ChecklistSection.vue` chips, settings tab 5 `finding-grades.vue` (`/check/audits/settings?tab=5`), `add-audit-finding.vue` grade/citation fields, `audit-all-findings.vue` grade filter, `audit-report-generated.vue` grade column; shared label helper `web_dashboard/src/util/audit-grades.ts`.
- **Agent helper:** `AUDIT_PROGRAM_GUIDE` documents `clauseIds`, `gradeId`, `clauseId`; `task_guide` matches clause-link intents.
- **Verification:** `docs/verification/WI-2022.md`.

## Crosswalks and version transitions (WI-2026)

- **Tables:** `clause_crosswalks`, `standard_transitions`, `standard_transition_items`, `cor_equivalency_documents`; seed `1795000000202-seed-cor-iso-crosswalk.ts` (19 COR element → ISO 45001:2018 rows).
- **Backend:** `web_backend/src/crosswalk/` — `CrosswalkService.mappedClauses`, `transition.ts` classification, `TransitionService`, `CorEquivalencyService`; `ClauseReferenceRegistry` in `web_backend/src/standards/clause-references.ts` with `checklist_question` and `evidence_link` providers (pinned document versions copied on remap).
- **API:** `/standards/crosswalks`, `/standards/versions/:toVersionId/transition`, `/standards/transitions`, `/standards/cor-equivalency`; permission submodule `standard_crosswalks`; action parent `standard_transition_item`.
- **Dashboard:** `/plan/standards/crosswalks`, `/plan/standards/transitions`, `/plan/standards/transitions/:id`, `/plan/standards/cor-equivalency`; locale block `standardsCrosswalks.*`.
- **Agent helper:** `STANDARD_TRANSITION_GUIDE` in `standard-transition.ts` (backend + dashboard).

## Standards library (WI-2003)

- **Data model:** `standards` (extended), `standard_versions`, `clauses`, `clause_scoring`, `clause_documented_information`, `clause_applicability`; implementations link via `standard_version_id` and `documented_information_id`.
- **Backend:** `web_backend/src/standards/` — `ClauseService`, `ClauseTreeImporter`, `LibraryController`, `StandardsCatalogService`. Import JSON format in `clause-tree.schema.ts`. Public clause output must use `ClauseService.toPublicClause` (strips `licensedText`).
- **Dashboard:** `/plan/standards/library` and `/plan/standards/library/:versionId` — `ClauseTree.vue`, clause drawer, import and applicability dialogs. Permission subject `standard_library` for import/applicability/licensed text; `standards:read` for trees.
- **Legacy migration:** frozen JSON `web_backend/src/migrations/data/1795000000001-legacy-standards.json`; titles helper `web_backend/src/standards/seed/legacy-clause-titles.ts`.
- **Agent helper:** `STANDARDS_LIBRARY_GUIDE` in `web_backend/src/agent-helper/standards-library.ts` and `web_dashboard/src/agent/standards-library.ts`.

## Agent helper (MCP)

- Dashboard boot loads `GET /ai/status` then starts the helper session only when `agent_helper` is on (`web_dashboard/src/components/ai/store/useAiStatus.ts`, `helper-client.ts` → `bootAgentHelper`). `AgentHelperNav` is hidden when the feature is off. There is no nav toggle and no `sessionStorage` opt-in.
- Broker ownership is **last tab wins**: a new dashboard tab preempts the previous waiter (`helper-broker.ts` `claim`); the client retries on any stray `409` from `/wait` instead of going unavailable.
- Buho sets `window.__buhoHost`; connected MCP is advertised on `window.__buhoOffer` for the shell.
- Nav entry opens `AgentHelperDialog` (`web_dashboard/src/components/agent/`) with MCP URL copy + full handoff text.
- Backend broker: `web_backend/src/agent-helper/`. Dashboard handoff copy must stay in sync with `web_dashboard/src/agent/confirmation.ts` (`helper-broker.spec.ts` on both sides).

## Document review cycle (WI-2017)

- **Migration:** `1795500000000-document-review-cycle.ts` — `next_review_date` (from `due_date`), review metadata, `document_versions.published_at`, `document_reviews`, OHSA flags, reminder anchor rename.
- **Backend:** `document-review.logic.ts` (`computeNextReviewDate`, `reviewStatus`), `DocumentReviewService` / `DocumentReviewController` — `POST|GET /documents/:id/reviews`, `GET /documents/review-report`, `GET /documents/ohsa-policies`; permission `documents:review`; errors `DOC_130`–`DOC_139`. Inbox source `document_review`; evidence `document_review`. Midnight document expiry crons removed.
- **Route order:** `DocumentReviewController` must register before `DocumentController` in `document.module.ts` so `review-report` and `ohsa-policies` are not caught by `GET /documents/:id` (see `fixed-get-route-shadow.spec.ts`).
- **Dashboard:** review fields on `document-form.vue`; `DocumentReviewDialog.vue`, `DocumentReviewStatusChip.vue`, `document-review-report.vue` at `/plan/documents/review-report`; list filters and columns on `main.vue`.
- **Agent helper:** `DOCUMENT_REVIEW_GUIDE` in `agent-helper/document-review.ts` and `agent/document-review.ts`.
- **Verification:** `docs/verification/WI-2017.md`.

## Epoch millisecond columns (FS-14)

- MySQL returns `BIGINT` epoch-ms fields as strings; TypeORM entities use `epochMillisTransformer` from `web_backend/src/util/epoch-millis.transformer.ts` on every `type: 'bigint'` column so comparisons and JSON responses stay numeric.
- Evidence binder controlling documents use `Document.nextReviewDate` (not legacy `approvalDueDate`) for `nextReviewDate` in clause detail.

## Commands (ticket runner `--test-cmd`)

Required build command: `cd web_backend && npm run build`
Required build command: `cd web_dashboard && npm run build`

| What | Command |
|------|---------|
| Agent helper gate | `php tests/run.php` (needs `npm ci` in both apps first) |
| Backend tests | `cd web_backend && npm test` |
| Migration metadata (no DB) | `cd web_backend && npm run migration:validate-metadata` |
| Backend coverage | `cd web_backend && npm run test:cov` |
| Dashboard unit tests | `cd web_dashboard && npm run test:unit run` |
| Dashboard build | `cd web_dashboard && npm run build` |
| Full WI gate | `cd web_backend && npm test -- --runInBand && cd ../web_dashboard && npm run test:unit && npm run build` |
| Export smoke (PDF + XLSX) | `cd web_backend && CHROMIUM_PATH="<chrome>" npm run export:smoke` |
| Browser check (library / COR import) | Start API + dashboard per row above; open `/plan/standards/library`, ISO and COR version pages |

## Register exports (WI-2007)

- **Module:** `web_backend/src/export/` — global `ExportModule`, `ExportService.xlsx(columns, rows, options)`, `ExportService.pdf(template, data, options)`, `exportResponse()`, `ExportFormatQueryDto`, limits 50k XLSX / 2k PDF table rows, errors `EXPORT_001`–`EXPORT_003`.
- **i18n:** `web_backend/src/i18n/{en,fr,ar}/exports.json`; dashboard `errors.export.*` and `export.*`.
- **Endpoints:** `GET /non-conformities/export?format=xlsx`, `GET /hazards/export?format=xlsx`, `GET /non-conformities/:id/export?format=pdf` (list filters / team scoping same as list).
- **PDF:** HTML templates in `web_backend/src/export/templates/` + per-report templates (e.g. `non-conformities/templates/non-conformity-report.template.ts`); Chromium via `CHROMIUM_PATH` (`deploy/api.Dockerfile` installs Debian chromium).
- **Dashboard:** `web_dashboard/src/components/common/ExportButton.vue` — pass `endpoint`, `formats`, `filenameBase`, current filters as `filterParams`.
- **Add a register XLSX:** declare `ExportColumn[]`, load rows with the same filters as the list (no pagination), call `ExportService.xlsx`, add `GET /<register>/export` before `GET :id`, wire `ExportButton` on the list view.
- **Add a report PDF:** implement `PdfTemplate` with `esc()` on all values, build data in the service (team-scoped), `GET /<register>/:id/export?format=pdf`.

After every ticket, run the full WI gate above (or at minimum backend `npm test` plus dashboard `npm run test:unit run` and `npm run build`). For DI or bootstrap bugs, also start `cd web_backend && npm run start:dev` and confirm Nest boots without dependency errors; start `cd web_dashboard && npm run dev` and confirm the Vite app loads.

## Inbox (WI-2016)

- **Backend:** `web_backend/src/inbox/` — `InboxSourceRegistry.register({ type, labelKey, kind, itemsFor })`; `InboxService.list` / `summary`; `GET /inbox` and `GET /inbox/summary`. Built-in sources register in `inbox.module.ts` `onModuleInit`. Permission subject `inbox` (`inbox:read`); migration `1795000000010-inbox-permission.ts` grants read on every existing role.
- **Later modules:** inject `InboxSourceRegistry` or call `InboxService.registerSource` from your module's `onModuleInit` and return up to 200 `InboxItem` rows per user (sorting and urgency are centralized).
- **Dashboard:** `/inbox` — `web_dashboard/src/components/inbox/`; nav badge via `InboxBadge.vue` (`GET /inbox/summary`); `/tasks` redirects to `/inbox`; detail routes under `/tasks/immediate-actions/:id` and `/tasks/corrective-actions/:id` unchanged. `GET /users/myTasks` unchanged.

## Standards library seeds (WI-2004)

- ISO full tree: `web_backend/src/standards/seed/iso-45001-2018.tree.json` loaded by migration `1795000000002-seed-iso-45001-cor-2020.ts`.
- COR element skeleton: `web_backend/src/standards/seed/cor-2020.tree.json`; customer questions via `cor-question-import.ts` and dashboard `cor-import-dialog.vue` on `cor-2020` version page.
- COR validation rolls up sub-element question points for elements 1, 8, and 14; grand total must be 554.

## Action engine (WI-2005)

- **Backend:** global `ActionsModule` — `web_backend/src/common/actions/` (`ActionParentRegistry`, `ActionService`, `GET/POST /actions`).

## Action change requests (WI-2011)

- **Backend:** `action_change_requests` table, `ActionChangeRequestService`, routes on `ActionController` (`POST/GET /actions/:id/change-requests`, `PUT /actions/change-requests/:id/decision|cancel`). Approved changes go through `ActionService.applyApprovedChangeRequest`.
- **Permission:** `action_change_requests` (service tag `actions`); Process Owner gets create/read/update.
- **Dashboard:** `request-change-dialog.vue`, `change-request-banner.vue`, wired on `tasks/view-immediate-action.vue`; API helpers in `common/endpoints.ts`.
- **Parents:** `nc` and `risk` register in `onModuleInit`; later registers call `ActionParentRegistry.register` (see `docs/SKILL.md`).
- **Dashboard:** shared `web_dashboard/src/components/common/immediate-actions.vue` with `parent-type` and `parent-id`; tasks stay `/tasks/immediate-actions/:id`.
- **Verification:** designated verifier, note required; owner cannot verify.

## Legal register (WI-2040, WI-2041)

- **Backend:** `web_backend/src/legal/` — instruments (org-wide), team-scoped requirements, topics, `LegalLinkRegistry` (hazard, document, risk_assessment, risk), evidence type `legal_requirement` with default clauses `iso-45001:6.1.3` and `cor:13`. API prefix `/legal`. Errors `LEGAL_001`+.
- **Ontario pack (WI-2041):** `web_backend/src/legal/packs/ontario.pack.json` loaded by `LegalPackService` (not migration). `GET /legal/packs`, `POST /legal/packs/ontario/load`, pending review endpoints; register queries filter `review_status=accepted`. Permissions `legal_packs` (read, create), `legal_requirements` action `accept`.
- **Migrations:** `1795000000010-legal-register.ts`, `1795000000011-legal-topics-seed.ts`, `1795100000002-legal-pack-review.ts`.
- **Dashboard:** `web_dashboard/src/components/legal-register/` at `/plan/legal-register` (locale `legalRegister.*`; do not use `legal.*` — that is Terms/Privacy). Settings tabs Topics/Packs; `/plan/legal-register/pack-review`; pending badge on register. `LegalRequirementsPanel.vue` on hazard, risk assessment, and document detail pages.
- **Agent helper:** `LEGAL_REGISTER_GUIDE` in `web_backend/src/agent-helper/legal-register.ts` and `web_dashboard/src/agent/legal-register.ts`; `task-guide.ts` matches legal register and Ontario starter pack intents.

## Sites, job roles and deadlines (WI-2002)

- **Backend:** `web_backend/src/sites/` (`SitesService.assertSiteLink`, `timeZoneOf`), `web_backend/src/job-roles/`, migration `1794498890068-sites-and-job-roles.ts`. APIs `/sites`, `/sites/options`, `/sites/:id/areas`, `/job-roles`, `PUT /users/:id/organization`.
- **Deadline helper:** All regulatory and business deadlines must use `web_backend/src/util/deadline.ts` (`addBusinessDays`, `addHours`, Ontario holidays). Backend zone math uses `@date-fns/tz`; default zone `America/Toronto`.
- **Users:** `primary_site_id`, `manager_id`, `user_job_roles`; risk assessments optional `site_id` / `site_area_id`.
- **Dashboard:** `/admin/sites`, `/admin/job-roles`; shared `SiteAreaSelect.vue`, `util/site-time.ts`, `SiteDate.vue`. Agent procedure `ORGANIZATION_SETUP_GUIDE` (`organization.ts` backend + dashboard).

## Evidence binder (WI-2027)

- **Backend:** `web_backend/src/evidence-binder/` — `GET /evidence/binder`, clause detail, owner, candidate accept/dismiss, settings.
- **Tables:** `clause_owners`, `evidence_binder_settings` (singleton `id=1`), `evidence_candidate_dismissals`; index `IDX_clause_evidence_clause_record_type` on `clause_evidence_links`.
- **Hook:** `clause-findings.provider.ts` — `NcClauseFindingsProvider` registers `openNonconformitiesByClause` from `nc_clauses` (WI-2030).
- **Dashboard:** `/check/evidence-binder` — `web_dashboard/src/components/evidence/evidence-binder.vue` (+ drawer, settings).
- **Permission:** `evidence_binder` (`read`, `update`), module_included.
- **Perf:** `web_backend/scripts/perf/evidence-binder.perf.ts` (requires local MySQL 8.4 for full 100k-link run).

## Consultation (WI-2053)

- **Backend:** `web_backend/src/consultation/` — API `/consultation`, `ConsultationRecordRegistry`, evidence type `consultation_record`.
- **Report:** `GET /consultation/participation-report`; dashboard `/do/consultation/report`.
- **Panel:** `web_dashboard/src/components/consultation/ConsultationPanel.vue` on risk assessment, document, hazard, audit programme, and NC investigation views.
- **Permissions:** subject `consultation_records` (`consultation` service tag).


## Annual OH&S meetings (WI-2076)

- **Backend:** `web_backend/src/ohs-meetings/` — API `/ohs-meetings`, `GET /ohs-meetings/annual-status`, agenda, bulk invite, sign-in, worker inputs, held/approve with signatures and PDF minutes; migration `1795400000000-ohs-meetings.ts`.
- **Registrations:** evidence type `ohs_meeting` (`cor:8.2`, `iso-45001:5.4`, `iso-45001:7.4.1`); reminder source `ohs_meeting` (anchor `meeting_date`); signature record type `ohs_meeting` (`attended`, `approved`); action parent `ohs_meeting_input`; notifications `service_tag` `ohs_meetings`.
- **Dashboard:** `/plan/ohs-meetings` (+ `/add`, `/:id`, `/:id/sign-in`) — `web_dashboard/src/components/ohs-meetings/`; annual list warning; `ClauseLinksPanel` on detail.
- **Permissions:** subject `ohs_meetings` (create, read, update, delete, approve).
- **Agent helper:** `OHS_MEETING_GUIDE` in `web_backend/src/agent-helper/ohs-meetings.ts` and `web_dashboard/src/agent/ohs-meetings.ts`.
- **Verification:** `docs/verification/WI-2076.md`.

## OH&S opportunities (WI-2060)

- **Backend:** `web_backend/src/ohs-opportunity/` — API `/ohs-opportunities`; status via `PUT .../:id/status`; action parent `ohs_opportunity`; evidence type `ohs_opportunity` default clause `iso-45001:6.1.2.3`; reminder source `ohs_opportunity` anchor `target_date`.
- **Dashboard:** `/plan/ohs-opportunities` — `web_dashboard/src/components/ohs-opportunities/` (list, form, detail with Actions + `ClauseLinksPanel`).
- **Permissions:** subject `ohs_opportunities` under `risk_management`; `service_tag` `ohs_opportunity`.
- **Migration:** `web_backend/src/migrations/1795300000000-ohs-opportunities.ts` table `ohs_opportunities`.

## Risk and hazards (WI-2001)

- **Backend:** `web_backend/src/risk/`, `web_backend/src/hazard/`. API base paths `/risks` and `/hazards`.
- **Score:** `PUT .../risks/:riskId/rpn` with `{ type: 'initial' \| 'residual', scaleIds: uuid[] }`; computed in `web_backend/src/risk/score.ts`.
- **Actions:** `immediate_actions.risk_id` and `parentType: 'risk'`; NC actions unchanged.
- **Review:** `risk_assessments.next_review_date`; reminder source `risk_assessment`.
- **Dashboard:** `/plan/risk-management`, `/plan/hazards` — routes in `risks/routes.ts` and `hazards/routes.ts`.

4es multi-tenant/process/site links are **not** ported; assessments use required `team_id`.

## Signatures (WI-2006)

- Backend: `web_backend/src/signatures/` — `SignatureService.sign()`, `registerRecordType()`, `GET|POST /signatures`, immutability subscriber. Table `signatures` (append-only).
- Wired on document approve/review/acknowledge/override and immediate-action verification.
- Record types: `document_version`, `immediate_action` (read via API; signing from flows). Permission subject `signatures` (`create`, `read`).
- Dashboard: `web_dashboard/src/components/signatures/SignaturePad.vue`, `SignatureList.vue`, `endpoints.ts`. Lists on document version history and `tasks/view-immediate-action.vue`.
- How-to for later tickets: `docs/skill.md`.

## Uploads (WI-2008)

- Every upload goes through `UploadPolicy.check` in `web_backend/src/common/local-file.service.ts` (`uploadFile`, `saveBytes`). Limits: `web_backend/src/common/upload-limits.ts` on all `FileInterceptor` / `FilesInterceptor` / `AnyFilesInterceptor` routes; playground uses `playgroundUploadLimits()`.
- Dashboard pre-check: `web_dashboard/src/util/upload-policy.ts` (keep in sync with `upload-policy.data.ts` via specs).
- Errors: `UPLOAD_001`–`UPLOAD_006` in `upload.errors.ts`; dashboard keys `errors.upload.*`.

## Evidence links (WI-2009)

- Module: `web_backend/src/evidence/` — `EvidenceRecordRegistry`, `EvidenceLinkService`, `EvidenceRuleSeeder`, `GET|POST|PUT|DELETE /evidence`.
- Tables: `clause_evidence_links`, `evidence_mapping_rules`; migrations `1795000000004-evidence-links.ts`, `1795000000005-evidence-links-from-implementations.ts`.
- Permissions: `evidence_links` (Process Owner), `evidence_rules` (Admin). Registrations under `evidence/registrations/`; call `applyRules` after create on audit instance/finding, risk assessment, non-conformity.
- Dashboard: `web_dashboard/src/components/evidence/` — `ClauseLinksPanel.vue`, `ClausePicker.vue`, `endpoints.ts`; admin rules at `/admin/evidence-rules` (`rules/routes.ts`, `rules/mainView.vue`). Panel on document detail, audit instance, audit finding edit, risk assessment detail, and NC Clauses tab; standards `clause-drawer.vue` lists linked records. Locales `evidence.*`; errors `errors.evidence.*`.
- Agent: `EVIDENCE_LINKS_GUIDE` in `web_backend/src/agent-helper/evidence-links.ts` and `web_dashboard/src/agent/evidence-links.ts` (kept in sync via `helper-broker.spec.ts`). How to register a type: `docs/skill.md` (WI-2009 section).

## AI foundation (WI-2092)

- **Backend:** `web_backend/src/ai/` — settings, status, call log, clause suggestions; permissions `ai_settings`, `ai_call_logs`, `ai_suggestions`; errors `AI_001`–`AI_009`.
- **Dashboard:** `web_dashboard/src/components/ai/` — `/admin/ai` (`AiSettingsView`, call log table), `AiSuggestionsPanel` on `ClauseLinksPanel`, `useAiStatus` store; locales `ai.*` and `errors.ai.*`.
- **Agent:** `CLAUSE_SUGGESTION_GUIDE` in `web_dashboard/src/agent/clause-suggestions.ts` (sync with backend `agent-helper/clause-suggestions.ts`); `task-guide` matches intent “suggest clauses for this record”.

## Purge (WI-2008)

- Module: `web_backend/src/purge/` — `PurgeRegistry.register(def)`, `PurgeService.registerGuard(guard)`, append-only `purge_log`, API under `/purge`.
- Dashboard: `web_dashboard/src/components/admin/purge/` at `/admin/purge` (agents must not purge; stated in route `meta.purpose`).
- To register a new purgeable register: add `definitions/<register>.purge.ts` implementing `PurgeDefinition`, register in `purge.module.ts`, and add module label + dashboard type label.

## CSV imports (WI-2012)

- **Backend:** `web_backend/src/imports/` — `ImportKindRegistry`, `CsvImportService`, `import_batches` table, kinds `sites`, `site_areas`, `job_roles`, `people`. Preview via `UploadPolicy`; commit in one transaction; batches expire 24 h after preview.
- **API:** `GET /imports/kinds`, `GET /imports/:kind/template`, `POST /imports/:kind/preview`, `GET /imports/batches/:id`, `POST /imports/batches/:id/commit`, `DELETE /imports/batches/:id`. Permission `imports` (`read`, `create`) plus each kind’s subject.
- **Dashboard:** `/admin/imports` — `web_dashboard/src/components/admin/imports/`; `?kind=` preselects kind; Commit disabled while `errorCount > 0`.
- **Agent helper:** `IMPORT_GUIDE` in `web_backend/src/agent-helper/imports.ts` and `web_dashboard/src/agent/imports.ts` (agent uploads; user commits).
- **New kind:** see `docs/skill.md` (WI-2012 section).

## Rules

- New endpoints: `@hasPermission` and entries in `web_backend/src/permissions/permissions.ts`.
- Schema: TypeORM migrations with working `down`; no `synchronize`.
- History: `@TrackChanges` on entities that users edit through the API.
- Agent helper: agents must not submit forms; user confirms in the UI (`submit_form` refusal).

## Gotchas

- `nest build` type-checks the whole backend; Jest does not. Run `cd web_backend && npm run build` on every ticket (see build-check skill). Decorated constructor parameters need `import type` (or a namespace import) for interface types — TS1272.
- `helper-broker.spec.ts` resolves `web_backend` via `webBackendRoot()` (supports `fourss/`, `WI-2001/`, or repo root layouts).
- `tests/run.php` runs scoped agent-helper Vitest and Jest suites only.
- `RiskService` uses `ImmediateActionCommonService`; register it in `risk.module.ts` with `TypeOrmModule.forFeature` for `ImmediateAction`, `ImmediateActionEvidence`, and `ImmediateActionComment` (same pattern as `non-conformity.module.ts`).
- Risk assessment list filters: dashboard uses `getOrgUnits` → `POST permissions/teams/user` (not 4es `permissions/org-unit/user`) and passes `team=` for org-unit filtering (`web_dashboard/src/components/risks/main.vue`).
- TypeORM `orderBy` on query builders must use entity property names (e.g. `a.createdAt`), not SQL column names (`a.created_at`), or `getMany()` can throw when combining order-by with joined selects.
- Paginated list queries with `innerJoin`, a partial `.select([...])`, and `orderBy` on a joined property need `.addSelect()` for each ORDER BY expression (e.g. `instrument.title`, `r.section`) or MySQL errors with `distinctAlias.<column>` (see FS-12 / `LegalService.listRequirements`).
- Nullable UUID FK columns typed as `string | null` need `@Column({ type: 'varchar', length: 36, nullable: true })` or `migration:run` fails with `DataTypeNotSupportedError` (reflect-metadata emits `Object` for unions). `npm run migration:validate-metadata` checks all entities the same way as the CLI without a live DB.
- Ported risk views still call `resolveProcessId`; fourss returns stub `fourss` so settings/add hrefs resolve to `/plan/risk-management/...` (not the list path).

## Psychosocial surveys (WI-2100)

- **Backend:** `web_backend/src/psychosocial-survey/` — anonymous pulse surveys, dimension indices (min group size 5), signals on hazards and risk assessments. API paths `/psychosocial-surveys`, `/me/surveys`, `/surveys/:id/questions|responses`; link signals on `risks/assessments/:id/survey-signals`. Daily close cron 01:00 America/Toronto.
- **Dashboard:** `web_dashboard/src/components/psychosocial-surveys/` — routes under `/plan/psychosocial-surveys`, worker respond `/surveys/:id/respond`, **My surveys** at `/surveys`. Panels: survey signals on hazard view, survey inputs on risk assessment view.
- **Migrations:** `1795000001000-psychosocial-surveys.ts`, `1795000001001-psychosocial-starter-template.ts` (psy tables only; `sites` and `users.primary_site_id` come from WI-2002 migrations).
- **Permissions:** submodule `psychosocial_surveys` under `risk_management`.
- **Agent helper:** `PSYCHOSOCIAL_SURVEY_GUIDE` in `psychosocial-survey.ts` (backend and dashboard copies must match).

## Worker concerns (WI-2054)

- **Backend:** `web_backend/src/worker-concerns/` — `POST/GET /worker-concerns` (handlers), self-service `POST /worker-concerns`, `GET /worker-concerns/my`, `POST /worker-concerns/track`; settings `GET/PUT /worker-concerns/settings`. Anonymous create suppresses history actor (`RequestContextService.setHistoryActorSuppressed`); tracking code SHA-256 only in DB.
- **Action / evidence:** parent type `worker_concern`; evidence type `worker_concern` with default clause `iso-45001:5.4`.
- **Dashboard:** `/do/concerns/new`, `/my`, `/track`, `/do/concerns`, `/do/concerns/:id`, `/settings` under `web_dashboard/src/components/worker-concerns/`. Home nav entry for submit has no permission subject; handler list uses `worker_concerns`.
- **Router:** Self-service concern routes declare `meta.actions` for agent-helper specs but no `subject`; `web_dashboard/src/router/permission-meta.ts` skips `hasPermissions` when no subject is set (login-only gate).
- **Agent helper:** `WORKER_CONCERNS_GUIDE` in `web_backend/src/agent-helper/worker-concerns.ts` and `web_dashboard/src/agent/worker-concerns.ts`; intents include suggestion(s), concern(s), raise a concern, anonymous report.

## Documents (WI-2019)

- `document_versions.revision_kind` (`major` \| `minor`, default `major`). From v2 onward, `reason_for_change` and `changes` (change summary) are required before a version enters review (POST `/documents/:id/versions` and first content upload on pending versions). Errors `DOC_150`–`DOC_154`.
- Dashboard: reason, change summary, and revision kind on new-version flows; version list revision chip and **Compare with previous**; compare page supports `?a=` / `?b=` query params, version metadata, and legacy HTML paragraph diff (`web_dashboard/src/components/document/version-paragraphs.ts`).

## Context of organization (WI-2013)

- **Backend:** `web_backend/src/organization/` — singleton `organization_profile` and `ohs_scopes` (+ `ohs_scope_sites`), team registers `context_issues` and `interested_parties`, routes `/organization/profile`, `/organization/scope`, `/context/issues`, `/context/interested-parties` with XLSX exports. Evidence types `context_issue` (4.1), `interested_party` (4.2), `ohs_scope` (4.3); scope document gets rule link to 4.3. Reminder sources `context_issue` and `interested_party` on `review_date`. Risk assessments accept `issueId` and `interestedPartyId`.
- **Migration:** `1795000000006-organization-context.ts`.
- **Dashboard:** `web_dashboard/src/components/context/` under `/context-of-organization/*`; `issues/endpoints.ts` and `interested-parties/endpoints.ts` re-export list helpers for risk assessment tabs.
- **Agent helper:** `CONTEXT_REGISTER_GUIDE` in `web_backend/src/agent-helper/context-register.ts` and `web_dashboard/src/agent/context-register.ts`.

## Contractors register (WI-2015)

- **Backend:** `web_backend/src/contractors/` — tables `contractors`, `contractor_contacts`, `contractor_sites` (migration `1795000000008-contractors.ts`). API `/contractors` with certificate file uploads (`UploadPolicy`), computed certificate status via `certificate-status.ts` and `util/deadline.ts` (America/Toronto, 30-day expiring window). XLSX export `GET /contractors/export?format=xlsx`. Evidence record type `contractor` with default clauses `iso-45001:8.1.4.2`, `cor:4`. Reminder source `contractor_certificate` (anchors `wsib_clearance_expiry`, `insurance_expiry`, `cor_expiry`).
- **Dashboard:** `web_dashboard/src/components/contractors/` at `/operations/contractors` — list with filters, add/edit form, detail tabs (contacts, certificates, sites, clauses).
- **Permission:** `contractors` (`operations/contractors`).

## Hours worked (WI-2014)

- **Backend:** `web_backend/src/hours-worked/` — table `hours_worked`, API `/hours-worked` (list, summary, CRUD, XLSX export), `HoursWorkedService.totals()` for KPI rates (WI-2082). Import kind `hours_worked` via `HoursWorkedImportKind`. Period validation uses `util/deadline.ts` `currentYearMonth` (America/Toronto).
- **Dashboard:** `web_dashboard/src/components/hours-worked/` at `/organization/hours-worked` — year grid, gap highlighting, dialog entry, import link to `/admin/imports?kind=hours_worked`, `ExportButton` → `GET /hours-worked/export?format=xlsx`.
- **Migration:** `1795000000007-hours-worked.ts`.

## Reminders (WI-2010)

- **Backend:** `web_backend/src/reminders/` — `ReminderService.sendDueReminders` creates in-app notifications, immediate or digest email per `users.reminder_delivery`, writes `reminder_sends`, and evaluates `reminder_escalations` via `EscalationService`. API: `/reminders/escalations`, `/reminders/sent`, `PATCH /users/me/reminder-delivery`.
- **Contract:** `ReminderMatch` sets `ownerUserId` and `siteId`; `ReminderRecipient` may include `userId`. Every new `ReminderSource` must populate these fields.
- **Dashboard:** `/admin/reminders?tab=rules|escalations|sent`; Profile toggle for digest vs immediate email.
- **Migration:** `1794498890069-reminder-delivery.ts` (escalations, sends, `users.reminder_delivery`, drops delivery FK for escalation ids, optional `site_id` on immediate actions). Sites and `users.manager_id` come from WI-2002 (`1794498890068-sites-and-job-roles.ts`).

## Audit programme coverage (WI-2024)

- **Migration:** `1795000000101-audit-coverage-planning.ts` — `audit_instances.site_id`, `audit_program_schedule_entries.site_id`, `audit_schedule_entry_clauses`, `audit_frequency_decisions`.
- **API:** `GET /audits/programs/:id/coverage?standardVersionId=`, `GET /audits/programs/:id/frequency-suggestions`, `POST /audits/programs/:id/frequency-decisions`. Pure matrix in `web_backend/src/audit/coverage.ts`; `AuditCoverageService`; planning signals in `web_backend/src/audit/planning/` (`AuditPlanningSignalRegistry`, risk + findings).
- **Dashboard:** `/check/audits/:id?tab=coverage|planning` — `program-coverage.vue`, `program-planning.vue`; schedule `siteId` / `clauseIds`; default programme duration 3 years.
- **Errors:** `AUDIT_110`–`AUDIT_119`.

## Non-conformity CAPA source, extent, participants (WI-2030)

- **Migrations:** `1795000000301-nc-source-extent-participants.ts`, `1795000000302-nc-cause-categories.ts` — `source`, breached `nc_clauses`, site/area, extent, `nc_risk_assessment_reviews`, `nc_participants`, cause category seeds, `is_major` on risk levels, RCA `cause_category_id`.
- **Backend:** extended `web_backend/src/non-conformities/` — `NcCapaService`, `nc-close-rules.ts` (+ spec), CRUD cause categories, extent/risk review/participants endpoints; evidence registration type `non_conformity` (`iso-45001:10.2`); `nc-clause-findings.provider.ts`.
- **Dashboard:** NC form/list/detail extent panel, investigation/RCA `NcParticipantsPanel`, `NcCauseCategorySelect` on five whys and cause/effect, cause categories settings tab 4, locales `nc.source`, `nc.extent`, `nc.participants`, `nc.causeCategories`.
- **Agent helper:** `NON_CONFORMITY_GUIDE` documents `source`, `clauseIds`, `siteId`, extent API, participants, `causeCategoryId`.
- **Verification:** `docs/verification/WI-2030.md` (migrations + manual UI checklist).

## Audit impartiality and competence (WI-2025)

- Migration `1795000000200-auditor-impartiality-competence.ts`; logic in `web_backend/src/audit/impartiality.ts` and `competence.ts`.
- Instance DTO `impartialityReasons`; API `GET/PUT /audits/settings` and personnel competence endpoints; permission `auditor_competence`.
- Reminder source `auditor_certificate` (`web_backend/src/reminders/sources/auditor-certificate.source.ts`).
- Dashboard: settings lead rule toggle, personnel Competence tab/dialog, impartiality warnings in `add-team-member-modal.vue` and auditee section of `schedule-audit-instance.vue` (`util/audit-impartiality.ts`, `audit-impartiality-fields.vue`), role `isLead` checkbox.

## Risk assessments: categories, controls, scoring, exposure (WI-2055)

- **Migrations:** `1795200000000-hazard-categories.ts` (hazard type tree + ISO seed via `hazard-categories.seed.ts`), `1795200000001-risk-controls-exposure.ts` (`risk_controls`, participants, job roles on risks, `inherent_rpn_id` / `current_rpn_id`, assessment site).
- **Backend:** extended `web_backend/src/risk/` and `web_backend/src/hazard/` — three-stage RPN (`inherent` | `current` | `residual`, `initial` alias), `scoreWarnings`, existing controls CRUD, legal links on `risk` and `risk_control` through WI-2040; errors `RISK_040`–`RISK_059`, `HAZARD_018`–`HAZARD_029`.
- **Dashboard:** hazard type tree with system categories (`hazards.categories.<code>`); assessment site/participants; risk exposure fields; `score-cards.vue`, `risk-controls.vue`; risk detail Existing controls tab (replaces universal-control modal).
- **Agent helper:** `RISK_ASSESSMENT_GUIDE` in `risk-assessment.ts` (backend + dashboard); OpenAPI tags on risk/hazard controllers.
- **Verification:** `docs/verification/WI-2055.md`.

## Gap assessments (WI-2034)

- **Backend:** `web_backend/src/gap/` — `/gap-assessments`, templates/scales under same prefix, `gap-score.ts`, built-in conformity/maturity scales and ISO 45001 template seed (`1795100000000-gap-assessments.ts`, `1795100000001-gap-builtin-template.ts`), `GapClauseReferenceProviders`, evidence type `gap_assessment`.
- **Route order:** `GapTemplateController` (fixed `scales` / `templates` GETs) must be registered **before** `GapController` (`GET :id`) in `gap.module.ts`; regression test `web_backend/src/util/fixed-get-route-shadow.spec.ts`.
- **Permissions:** `gap_assessments` with submodule `gap_templates`; dashboard under `/check/gap-assessments`.
- **Dashboard:** `web_dashboard/src/components/gap/` (list, start, score items, templates, scales).
- **Agent helper:** `GAP_ASSESSMENT_GUIDE` in `gap-assessment.ts` (backend + dashboard), matched by `task_guide`.
- **Verification:** `docs/verification/WI-2034.md`.

## Data residency (WI-2099)

- API: `web_backend/src/residency/` — `GET /system/data-residency`, startup warn logs, `hosting-location.ts` (DigitalOcean / AWS / GCP metadata on `169.254.169.254` or `metadata.google.internal`), `region-country.ts` region→country maps.
- Env: `DATA_RESIDENCY` (default `CA`), `EMAIL_TRANSPORT` / `SMTP_*`, `EMAIL_MINIMAL=auto|false`. Hosting region/country are **not** read from `.env` (FS-9).
- Email: nodemailer SMTP transport; minimal notification/reminder bodies when mail leaves Canada (Resend counts as outside).
- AI: migration `1795000000007-ai-cross-border-ack.ts`; acknowledgement on `/admin/ai` gates `AiFeatureGuard` and agent helper.
- Dashboard: `/admin/data-residency`, home banner when status is `not_compliant`; permission `data_residency:read`.
- Docs: `docs/deployment/data-residency.md`, manual checklist `docs/verification/WI-2099.md`.

## AI readiness scan (WI-2093)

- **Backend:** `web_backend/src/ai/readiness-scan.*`, tables `ai_readiness_scans`, `ai_gap_findings`, citations `owner_type` `gap_finding`. Routes `/ai/readiness-scans`, `PUT /ai/gap-findings/:id/decision`; feature `readiness_scan`.
- **Gap:** `GapService.createAssessmentFromTemplate`, `applyReadinessAcceptedFinding` (results, `gapDescription`, evidence on accept).
- **Dashboard:** `web_dashboard/src/components/ai/readiness-scan/`; gap list start dialog; detail summary + `AiFindingsPanel`; `/check/gap-assessments/:id/readiness-scan`.
- **Agent:** `READINESS_SCAN_GUIDE` (backend + dashboard copies); `task_guide` for readiness / manual scan intents.

## Changelog

- FS-13: Fixed Nest controller registration order so fixed-path GETs (`gap-assessments/scales|templates`, `documents/review-report|ohsa-policies`) are not shadowed by `GET :id`; added `fixed-get-route-shadow.spec.ts`.
- FS-12: `GET /legal/requirements` list query adds ORDER BY columns to the SELECT so TypeORM paginated distinct subqueries work when sorting by instrument title.
- FS-10: Router permission guard ignores routes with `meta.actions` but no subject so Report a concern no longer redirects signed-in users to Login.
- FS-9: Data residency report uses cloud instance metadata for hosting region and country instead of `HOSTING_REGION` / `HOSTING_COUNTRY` env vars (`HostingLocationService`).
- WI-2016: Unified inbox API (`InboxSource` registry, six built-in sources, `inbox:read` migration), dashboard `/inbox` with overdue nav badge, and `/tasks` redirect.
- WI-2099: Canadian data residency report, SMTP/minimal email, AI cross-border acknowledgement, admin residency page, and deployment guide.
- WI-2093: AI readiness scan drafts gap assessments with verified citations, human review UI, and agent procedure.
- WI-2092: AI settings/call log admin UI, per-user feature status, clause suggestion review panel, agent helper gated on `agent_helper`, and dashboard AI i18n/errors.
- WI-2076: Annual all-employee OH&S meetings module (API, migration, dashboard, reminders, evidence, signatures, actions, PDF minutes, agent guide).
- WI-2055: ISO 45001 hazard categories, existing controls by hierarchy, inherent/current/residual scoring, assessment site and participants, risk exposure and legal links, and `RISK_ASSESSMENT_GUIDE`.
- WI-2041: Ontario starter pack data file, on-demand sector load, pending/review workflow, pack settings and pack-review UI, migration for pack/review columns.
- WI-2034: Gap assessment register with templates, built-in ISO 45001 seed, conformity/maturity scales, clause-reference providers, dashboard under Check, and agent `GAP_ASSESSMENT_GUIDE`.
- WI-2030: Non-conformity source, breached clauses, site, extent and risk reviews, investigation/RCA participants, configurable cause categories, close rules, evidence and clause-findings registration, and dashboard CAPA UI.
- WI-2025: Auditor impartiality reasons on team members, competence records, configurable lead competence rule, certificate expiry reminders, and dashboard/API surfaces.
- WI-2024: Programme coverage matrix, risk-based frequency suggestions/decisions, site and planned-clause schedule links, and Coverage/Planning tabs on audit programme detail.
- WI-2026: Clause crosswalks, COR–ISO seed, version transition report/plan with reference remap, COR equivalency checklist, dashboard routes, and `STANDARD_TRANSITION_GUIDE`.
- WI-2023: Audit plan and sampling on instances and responses, extended lifecycle statuses, server PDF audit report preview/issue with recipients and clause 9.2 evidence, and dashboard/agent-helper updates.
- WI-2022: Clause links on checklist questions, configurable finding grades, citation validation on nonconformities, clause search API, and audit dashboard/settings UI with tests.
- WI-2015: Contractor companies register (API, certificates, reminders, evidence type `contractor`, XLSX export, dashboard `/operations/contractors`).
- WI-2014: Monthly hours worked per site (`hours_worked`, CRUD/summary/totals, CSV import kind, XLSX export, and `/organization/hours-worked` grid).
- WI-2013: Organization profile, OH&S scope, context and interested-party registers (API, exports, reminders, evidence), dashboard `/context-of-organization`, and risk assessment issue/party links.
- WI-2011: Action due date and owner change requests (`action_change_requests`), decider workflow on action detail, notifications via `actions` service tag.
- WI-2010: Reminder in-app and email delivery, daily digest preference, escalation rules, sent log, and admin UI tabs.
- WI-2054: Worker suggestions and concerns module (anonymous tracking, handler triage, actions, evidence, dashboard routes, agent guide).
- WI-2009: Clause evidence links API, mapping rules admin UI, `ClauseLinksPanel`/`ClausePicker` on five record screens, clause drawer linked records, dashboard `EVIDENCE_LINKS_GUIDE`.
- WI-2007: Shared `ExportService` (XLSX + PDF/Chromium), NC and hazard register Excel exports, NC report PDF, `ExportButton.vue`, and export i18n.
- WI-2005: One action engine — `/actions`, parent registry, verifier and hierarchy rules, parent-agnostic My tasks, shared immediate-actions panel.
- WI-2003: Versioned standards clause model in MySQL, legacy config migrated to data, standards library UI, applicability and private licensed text, `ClauseService`/`ClauseTreeImporter`.
- WI-2019: Document version reason, change summary, revision kind, and compare-page redline for legacy HTML versions.
- WI-2060: OH&S opportunities register (API, evidence 6.1.2.3, actions, reminders, dashboard under Plan).
- WI-2100: Psychosocial survey module, starter pulse template, dashboard routes and hazard/assessment signal panels, FR-FUT-03 inputs.
- WI-2001: Ported 4es risk assessment and hazard modules to fourss teams, API-computed scores, immediate actions on risks, migrations, dashboard routes, and tests.
- FS-2: Agent helper MCP always on in browser and Buho; removed nav toggle; dialog adds MCP URL copy; updated handoff messages.
- FS-3: Registered `ImmediateActionCommonService` in `RiskModule`; skill documents post-ticket backend/dashboard verification.
- FS-4: Risk assessment list uses fourss team filter API and `team` query param; list API joins `createdBy` and accepts `organizationUnit` as a team alias.
- FS-5: Risk assessment and risk list queries order by `createdAt` property paths so TypeORM list pagination does not crash.
- FS-6: Agent helper last-tab-wins ownership (no 409 on reload/second tab); `resolveProcessId` stub fixes risk settings and add-assessment buttons on `/plan/risk-management`.
- FS-7: Repaired ~138 `nest build` TypeScript errors accumulated on `main` (import type for decorators, merged duplicate symbols, updated callers to current service signatures); backend `npm test` uses `--forceExit` so Jest closes after suites; no runtime or OpenAPI behaviour change.
- FS-8: Explicit `varchar(36)` on RCA `cause_category_id` columns fixes `migration:run` `DataTypeNotSupportedError`; added `migration:validate-metadata` script for CI without MySQL.
- WI-2027: Evidence binder API and `/check/evidence-binder` UI with crosswalk candidates, stale months setting, and `EVIDENCE_BINDER_GUIDE` for the agent helper.
- WI-2004: ISO 45001 + Amd 1:2024 and COR 2020 seed trees, COR question import API/template, dashboard COR import dialog and clause tree scoring badges.
- WI-2040: Legal register backend module, migrations and topic seed, dashboard `/plan/legal-register`, link registry and panels, permissions `legal_register`, agent helper guide.
- WI-2002: Sites, areas, job roles, user organization fields, risk assessment site/area links, Ontario business-day deadline helper, and admin dashboard modules with site-local date display.
- WI-2006: Append-only `signatures` table and module; immutable sign-offs for document actions and action verification; dashboard SignaturePad and SignatureList.
- WI-2008: UploadPolicy on all uploads, multer limits on interceptors, dashboard upload pre-check, and administrator purge (`/purge`, `/admin/purge`, hazards/risk assessments/reminder rules).
- WI-2012: Generic CSV import framework (`import_batches`, four organization kinds), `/admin/imports` preview-and-commit UI, and `IMPORT_GUIDE` for the agent helper.
- WI-2053: Worker consultation records, participation report, ConsultationPanel, and consultation_records permissions.
- WI-2017: Document review cycle (next review date, periodic reviews, review report, OHSA policy flags); removed document expiry crons; dashboard review dialog and report page; merged `main` inbox module with periodic `document_review` items in `DocumentReviewInboxSource`.
