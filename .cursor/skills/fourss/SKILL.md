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

## Commands (ticket runner `--test-cmd`)

| What | Command |
|------|---------|
| Backend tests | `cd web_backend && npm test` |
| Backend coverage | `cd web_backend && npm run test:cov` |
| Dashboard unit tests | `cd web_dashboard && npm run test:unit run` |
| Dashboard build | `cd web_dashboard && npm run build` |
| Full WI gate | `cd web_backend && npm test && cd ../web_dashboard && npm run test:unit run && npm run build` |

## Risk and hazards (WI-2001)

- **Backend:** `web_backend/src/risk/` (matrices, assessments, risks, RPN scores, activities, factors, ranges, types), `web_backend/src/hazard/` (hazard register and assessment links). API base paths `/risks` and `/hazards`.
- **Score:** `PUT .../risks/:riskId/rpn` with `{ type: 'initial' \| 'residual', scaleIds: uuid[] }`; computed in `web_backend/src/risk/score.ts` (product of scale value × factor weight, 2 decimals).
- **Actions:** `immediate_actions.risk_id` and `parentType: 'risk'` in `immediate-action-common.service.ts`; NC actions unchanged.
- **Review:** `risk_assessments.next_review_date` from matrix review period; reminder source `risk_assessment` in `web_backend/src/reminders/sources/risk-assessment.source.ts`.
- **Dashboard:** `/plan/risk-management`, `/plan/risk-management/settings`, `/plan/hazards` — routes in `web_dashboard/src/components/risks/routes.ts` and `hazards/routes.ts`.
- **Default matrix:** migration `1794498890067-risk-default-matrix.ts` seeds 5×5 likelihood × severity.
- **Errors:** `RISK_*` / `HAZARD_*` in `risk.errors.ts` / `hazard.errors.ts`; dashboard keys `errors.risk.*` / `errors.hazard.*`.

4es multi-tenant/process/site links are **not** ported; assessments use required `team_id`. Matrices/activities with no team rows are global.

## Rules

- New endpoints: `@hasPermission` and entries in `web_backend/src/permissions/permissions.ts`.
- Schema: TypeORM migrations with working `down`; no `synchronize`.
- History: `@TrackChanges` on entities that users edit through the API.
- Jest specs beside backend code; Vitest beside dashboard components.

## Gotchas

- Dashboard repo root in CI may be `fourss/` nested; `helper-broker.spec.ts` resolves `web_backend` as `fourss/web_backend` or `web_backend`.
- Risk UI still shows legacy 4es labels for process/site in places; API and team scoping are fourss-native.

## Changelog

- WI-2001: Ported 4es risk assessment and hazard modules to fourss teams, API-computed scores, immediate actions on risks, migrations, dashboard routes, and tests.