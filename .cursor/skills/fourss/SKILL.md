---
name: fourss
description: What Fourss is, how it is built, and the rules that must not be broken. Use before changing code in this repository.
---

# Fourss

Living project memory for the Fourss OH&S / document-and-audit stack. Update this file on every ticket branch before reporting.

## What the project is

Nest 11 API (`web_backend`, TypeORM, MySQL, Redis, RabbitMQ) and Vue 3 dashboard (`web_dashboard`, Pinia, Tailwind, locales en/fr/ar), deployed with Buho Deploy. Spec and backlog: `docs/ohs-spec.md`, `docs/fourss-work-items.json`.

## Agent helper (MCP)

- Dashboard boot always starts the helper session (`web_dashboard/src/agent/helper-client.ts` → `bootAgentHelper`). There is no nav toggle and no `sessionStorage` opt-in.
- Buho sets `window.__buhoHost`; connected MCP is advertised on `window.__buhoOffer` for the shell.
- Nav entry opens `AgentHelperDialog` (`web_dashboard/src/components/agent/`) with MCP URL copy + full handoff text.
- Backend broker: `web_backend/src/agent-helper/` (`helper-broker.ts`, `instructions.ts`). Dashboard handoff copy must stay in sync with `web_dashboard/src/agent/confirmation.ts` (see `helper-broker.spec.ts` on both sides).

## Commands

| What | Command |
|---|---|
| Dashboard unit tests | `cd web_dashboard && npm run test:unit` |
| Backend unit tests | `cd web_backend && npm test` |
| Ticket runner test (agent helper) | `php tests/run.php` (needs `npm ci` in both apps first) |

## Non-negotiable rules

- Nest modules: permissions on every endpoint, `formatResponse`, migrations for schema changes.
- Extend existing modules; do not rebuild parallel systems (see `docs/ohs-spec.md` CON-*).
- Agent helper: agents must not submit forms; user confirms in the UI (`submit_form` refusal).

## Gotchas

- `helper-broker.spec.ts` in the dashboard resolves the repo root as `../../..` from `web_dashboard/src/agent/` (not `fourss/`).
- `tests/run.php` runs scoped agent-helper Vitest and Jest suites only.

## Changelog

- FS-2: Agent helper MCP always on in browser and Buho; removed nav toggle; dialog adds MCP URL copy; updated handoff messages.