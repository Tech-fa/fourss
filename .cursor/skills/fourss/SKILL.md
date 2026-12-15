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

## Risk and hazards (WI-2001)

- **Backend:** `web_backend/src/risk/`, `web_backend/src/hazard/`. API base paths `/risks` and `/hazards`.
- **Score:** `PUT .../risks/:riskId/rpn` with `{ type: 'initial' \| 'residual', scaleIds: uuid[] }`; computed in `web_backend/src/risk/score.ts`.
- **Actions:** `immediate_actions.risk_id` and `parentType: 'risk'`; NC actions unchanged.
- **Review:** `risk_assessments.next_review_date`; reminder source `risk_assessment`.
- **Dashboard:** `/plan/risk-management`, `/plan/hazards` — routes in `risks/routes.ts` and `hazards/routes.ts`.

4es multi-tenant/process/site links are **not** ported; assessments use required `team_id`.

## Uploads (WI-2008)

- Every upload goes through `UploadPolicy.check` in `web_backend/src/common/local-file.service.ts` (`uploadFile`, `saveBytes`). Limits: `web_backend/src/common/upload-limits.ts` on all `FileInterceptor` / `FilesInterceptor` / `AnyFilesInterceptor` routes; playground uses `playgroundUploadLimits()`.
- Dashboard pre-check: `web_dashboard/src/util/upload-policy.ts` (keep in sync with `upload-policy.data.ts` via specs).
- Errors: `UPLOAD_001`–`UPLOAD_006` in `upload.errors.ts`; dashboard keys `errors.upload.*`.

## Purge (WI-2008)

- Module: `web_backend/src/purge/` — `PurgeRegistry.register(def)`, `PurgeService.registerGuard(guard)`, append-only `purge_log`, API under `/purge`.
- Dashboard: `web_dashboard/src/components/admin/purge/` at `/admin/purge` (agents must not purge; stated in route `meta.purpose`).
- To register a new purgeable register: add `definitions/<register>.purge.ts` implementing `PurgeDefinition`, register in `purge.module.ts`, and add module label + dashboard type label.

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

- WI-2001: Ported 4es risk assessment and hazard modules to fourss teams, API-computed scores, immediate actions on risks, migrations, dashboard routes, and tests.
- FS-2: Agent helper MCP always on in browser and Buho; removed nav toggle; dialog adds MCP URL copy; updated handoff messages.
- FS-3: Registered `ImmediateActionCommonService` in `RiskModule`; skill documents post-ticket backend/dashboard verification.
- FS-4: Risk assessment list uses fourss team filter API and `team` query param; list API joins `createdBy` and accepts `organizationUnit` as a team alias.
- FS-5: Risk assessment and risk list queries order by `createdAt` property paths so TypeORM list pagination does not crash.
- FS-6: Agent helper last-tab-wins ownership (no 409 on reload/second tab); `resolveProcessId` stub fixes risk settings and add-assessment buttons on `/plan/risk-management`.
- WI-2008: UploadPolicy on all uploads, multer limits on interceptors, dashboard upload pre-check, and administrator purge (`/purge`, `/admin/purge`, hazards/risk assessments/reminder rules).