# Fourss OH&S: big picture

Fourss is a document and audit application: a Nest 11 API (`web_backend`, TypeORM on MySQL 8.4, Redis, RabbitMQ) and a Vue 3 dashboard (`web_dashboard`, Pinia, Tailwind, locales en, fr and ar), shipped as Docker images and deployed by Buho Deploy. It already has document control (versions, approvals, acknowledgements, change requests), internal audits (programmes, checklists, findings, reports), non-conformities with root cause analysis and corrective actions, rule-based email reminders, a standards catalogue of required documents (including ISO 45001), external auditor share links, change history and an AI agent helper.

This backlog turns fourss into an OH&S management system for an Ontario customer that must hold ISO 45001 certification and IHSA COR 2020.

## Commitments

- **Extend, do not rebuild.** New areas reuse fourss documents, audits, non-conformities, immediate actions, reminders, history, permissions and share links.
- **Standards are data.** ISO 45001 (2018 + Amd 1:2024, and the 2027 revision when published) and COR 2020 are clause trees with crosswalks, not code.
- **Every record proves something.** Documents and records link to the ISO clauses and COR questions they evidence; the binder and readiness scores come from those links.
- **Nothing is forgotten.** Every due date is a reminder anchor with escalation.
- **AI assists, people decide.** Suggestions carry citations and need approval.

## Order of work

1. **E01 Risk and hazards:** WI-2001 ports the 4es risk assessment and hazard module (read-only source: `/Users/alifawaz/Documents/ali/umb_apps/4es_backend/src/risk`, `src/hazard`, and `4es_dashboard/src/components/risks`, `hazards`) onto fourss models: no client tenancy, teams instead of organization units and processes, server-computed scores.
2. **E02 Foundations:** sites, job roles, one action engine, the clause model and evidence links. Most later epics need it.
3. Then gap analysis and certification, documents and audits, CAPA, legal register, people, field operations, management review and KPIs, COR 2020, reminders and AI (spec Appendix A).

## Where things are

- Specification with requirement ids: `docs/ohs-spec.md` (also the knowledge document "Product specification")
- Research notes and sources (ISO 45001, Ontario law and COR, competitors): `docs/research/ohs-research.md`
- Backlog: `docs/fourss-work-items.json`
- Project skill: `.cursor/skills/fourss/SKILL.md` (created by the first ticket)
- Backend modules: `web_backend/src/<module>/`; migrations: `web_backend/src/migrations/`
- Dashboard modules: `web_dashboard/src/components/<module>/`; locales: `web_dashboard/src/locales/`

## Words

- **Team:** fourss's access unit (flat). Permissions are granted per team through roles.
- **Matrix:** a risk setting of factors with scales and weights, risk levels with bands and colours, a threshold and a review period.
- **COR:** Certificate of Recognition from IHSA; 14 elements, 554 points; pass at 80% overall, 65% per element and every legislated question.
- **JHSC:** joint health and safety committee under OHSA s.9.
