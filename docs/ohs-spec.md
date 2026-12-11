# Fourss OH&S: product requirements specification (ISO 45001 and Ontario COR)

| | |
|---|---|
| Document | Software requirements specification (functional and non-functional) |
| Product | Fourss, extended into an occupational health and safety (OH&S) management system |
| Version | 0.1, 2026-12-11 |
| Status | Draft for review by the customer, the product owner and the development team |
| Backlog | `docs/fourss-work-items.json` (work items `WI-2001` upwards) |
| Related | `docs/research/ohs-research.md` (research notes, competitor analysis and sources) |

## How to read this document

- **Requirement IDs** are `FR-<AREA>-nn` (functional) and `NFR-<AREA>-nn` (non-functional). IDs never change meaning. A removed requirement keeps its ID and is marked *withdrawn*.
- **Priority** is MoSCoW: **M** must, **S** should, **C** could. "Must" means the customer cannot use the area for certification or COR without it.
- **Today** under each area says what fourss already has, so a work item extends existing modules instead of rebuilding them.
- **"The platform shall"** is a binding requirement. Values marked **(proposed)** are not decided yet. They are listed in section 9 for confirmation and become binding once approved.
- **[verify]** marks a legal or scheme fact taken from a secondary source. It must be checked against e-Laws, IHSA or the certification body before the requirement that uses it is accepted.
- Clause titles of ISO standards are quoted. Requirement text is paraphrased: ISO text is copyrighted and is never stored in the product. Customers enter or license the full text themselves.

---

## 1. Introduction

### 1.1 Purpose

This document states what fourss must do to let an Ontario organization run an ISO 45001 OH&S management system, pass and keep ISO 45001 certification, and achieve and maintain the IHSA Certificate of Recognition (COR 2020). It covers the thirteen needs the customer listed:

| # | Customer need | Area(s) in this document |
|---|---|---|
| 1 | ISO 45001 compliance monitoring and gap analysis | 3.3 STD, 3.4 GAP |
| 2 | Internal audit planning, completion and reporting | 3.5 AUD |
| 3 | Preparation for annual surveillance and recertification audits | 3.6 CRT |
| 4 | Document control, revision tracking and annual reviews | 3.7 DOC |
| 5 | Corrective action tracking and verification of effectiveness | 3.8 CAPA |
| 6 | Legal compliance registers and legislative updates | 3.9 LEG |
| 7 | Management reviews and associated action items | 3.10 MR |
| 8 | Training and competency records | 3.11 TRN |
| 9 | Hazard identification and risk assessments | 3.12 RSK |
| 10 | Workplace inspections and incident investigations | 3.13 INS, 3.14 INC |
| 11 | Automatic reminders for outstanding actions, document reviews and upcoming audits | 3.15 RMD |
| 12 | Organizing and linking supporting evidence to individual ISO 45001 clauses | 3.16 EVD |
| 13 | COR certification and maintenance requirements in Ontario | 3.17 COR, 3.18 OPS |

Cross-cutting areas that several needs depend on: organization structure and sites (3.1 ORG), one action engine (3.2 ACT), the other COR elements (3.18 OPS), worker consultation and the joint health and safety committee (3.19 WRK), KPIs and dashboards (3.20 KPI) and AI assistants (3.21 AI).

### 1.2 Product summary

Fourss is a document and audit application: a Nest API (`web_backend`) and a Vue 3 dashboard (`web_dashboard`) on MySQL, Redis and RabbitMQ, shipped as Docker images and deployed by Buho Deploy. It already has document control with versions, approvals and acknowledgements; internal audit programmes, checklists, findings and reports; non-conformities with root cause analysis and corrective actions; rule-based email reminders; a standards catalogue (ISO 9001, 27001, 45001, 14001) of required documented information; external auditor share links; a change history; and an AI agent helper that drives the dashboard.

This specification turns fourss into an OH&S management system by:

- **adding the missing OH&S registers:** hazards and risk assessments (ported from 4es), legal requirements, training and competence, inspections, incidents, management reviews, worker consultation and the JHSC;
- **making standards data, not code:** a versioned clause tree for ISO 45001 and the 14 elements and questions of IHSA COR 2020, with crosswalks, so every record can be filed against the clauses and COR questions it proves;
- **making readiness measurable:** a live gap assessment, a clause and COR element evidence binder, a readiness score and a certification calendar;
- **closing loops automatically:** one action engine for every source, reminders and escalation for every due date, and effectiveness checks that reopen actions that did not work;
- **using AI to assist, never to decide:** suggesting clause mappings, drafting management review inputs and gap reports, and reading uploaded documents, with citations and a person's approval every time.

### 1.3 Goals and success measures

| Goal | Measure |
|---|---|
| Ready for the certification body | A customer can export a complete ISO 45001 evidence pack, with at least one current evidence item for every applicable clause, in under 5 minutes |
| Ready for the COR auditor | The COR 2020 readiness board shows a projected score per element and overall from live data, and flags every failed legislated question |
| Nothing is forgotten | 100% of due dates (actions, document reviews, audits, inspections, training expiries, legal evaluations, management reviews, surveillance audits) are covered by a reminder rule |
| Actions work | Every corrective action reaches a dated effectiveness check; ineffective actions are reopened, not closed |
| One system | No OH&S register is kept in a spreadsheet outside fourss |
| Trusted AI | Every AI suggestion cites its source and needs a person's approval; no AI output changes a record without it |

### 1.4 Scope

**In scope:** every area in section 3, for one organization with several sites, in English, French and Arabic (the languages fourss already ships). Ontario is the first jurisdiction: its legislation pack, incident reporting rules, JHSC rules and COR 2020 are built in.

**Out of scope (this version):**
- Certifying anyone. Fourss prepares evidence; a certification body or IHSA auditor decides.
- Submitting audits to AuditSoft or Form 7 to WSIB electronically. Fourss exports data in a form that can be entered; electronic submission is a later decision (section 9).
- Licensed regulatory content feeds (Enhesa, CCOHS enviroOSH). The legal register works with customer-maintained content and a starter Ontario pack; a feed connector is a later decision.
- Payroll and HR system of record. Fourss imports people and roles; it does not replace an HRIS.
- Occupational health case management (medical surveillance, return to work). Anticipated by the ISO 45001 revision; see 3.22.
- Native mobile apps. The dashboard is made responsive and usable on a phone for inspections and incident reports; offline capture is a could (3.13).

### 1.5 Competitive position

Research (section 10 and `docs/research/ohs-research.md`) shows:

- **Enterprise EHS suites** (Intelex, Cority, VelocityEHS, Benchmark Gensuite, Sphera, Enablon) cover every area but are expensive, take months to implement and are criticized for complexity. None ships a ready ISO 45001 clause-by-clause evidence map or Ontario COR 2020 tooling.
- **Inspection-first tools** (SafetyCulture, SiteDocs, Workhub) win on mobile forms but are weak on document control, legal registers, management review and clause mapping.
- **Conformio** (Advisera), the best known step-by-step ISO implementation tool, supports only ISO 27001; for ISO 45001 Advisera sells a document toolkit only.
- **SALUS** is the only product with COR readiness per element and AI evidence assembly, and it is aimed at Western Canada, not IHSA COR 2020.

Fourss's position: **document- and audit-first OH&S management for Ontario**, with ISO 45001 and COR 2020 pre-loaded, an always-current evidence binder per clause and per COR question, and AI that assembles evidence and drafts work for a person to approve.

---

## 2. Overall description

### 2.1 Product context

Fourss runs as one deployment per customer (Buho Deploy). It has no tenant column; the customer's organization is the whole database. Access is scoped by **teams** (`teams`, `team_members`) with roles that hold permissions. Standards are configured in code today (`web_backend/src/standards/standards.config.ts`); this specification moves the clause tree and the COR question set into data (3.3).

### 2.2 User classes and roles

Roles are fourss roles (permission sets) granted per team. The default role set is extended with:

| Role | Uses fourss to |
|---|---|
| Top management | Approve the policy, attend and sign management reviews, see readiness and KPIs |
| OH&S manager / COR coordinator | Run the system: registers, gap assessments, audit programme, certification calendar, COR maintenance |
| Process or site owner | Own risks, documents, legal requirements and actions for their area |
| Supervisor | Run inspections, report and investigate incidents, deliver toolbox talks, verify competence |
| Worker | Report hazards and incidents, acknowledge documents, take part in risk assessments and investigations, see own training |
| JHSC member / health and safety representative | Inspect monthly, record recommendations, take part in investigations, read minutes |
| Internal auditor | Plan and perform internal audits and COR internal maintenance audits |
| External auditor (guest) | Read an evidence pack through an expiring share link, without an account |
| Administrator | Configure sites, roles, templates, matrices, reminder rules and standards |

### 2.3 Operating environment

As fourss today: Node 22 API on port 3012, nginx-served dashboard, MySQL 8.4, Redis 7, RabbitMQ 3, local-disk file storage on a Docker volume. Supported browsers: current Chrome, Edge, Firefox and Safari, desktop and mobile.

### 2.4 Design and implementation constraints

- **CON-01:** Build inside the existing apps and patterns: Nest 11 modules (`*.module.ts`, controller, service, `dtos.ts`, `*.errors.ts`, entities), TypeORM 0.3 with hand-reviewed migrations in `web_backend/src/migrations`, `formatResponse` responses, `catalogHttpError` error codes, `@hasPermission` on every endpoint, `@TrackChanges` for history; Vue 3 + Pinia + Tailwind, per-module `routes.ts` and `endpoints.ts`, locales in `en`, `fr` and `ar`.
- **CON-02:** New tables use `uuid` primary keys, `bigint` epoch-millisecond `created_at`/`updated_at`, a `deleted` flag for soft delete, and snake_case column names.
- **CON-03:** One action engine (3.2) serves every source. New modules do not add their own action tables.
- **CON-04:** Reminders are `ReminderSource` classes registered with the existing reminder service (`web_backend/src/reminders/`), not new cron jobs.
- **CON-05:** ISO requirement text is not stored or shipped. Clause numbers and titles, paraphrased guidance and customer-entered text only.
- **CON-06:** COR 2020 questions are loaded from the IHSA audit tool with IHSA's permission or entered by the customer [verify licensing, section 9].
- **CON-07:** AI features go through the existing agent helper and document AI index. A person approves every AI change.

### 2.5 Assumptions and dependencies

- The customer is a single legal employer in Ontario with one or more sites, under OHSA and, where relevant, O. Reg. 213/91 (construction) or Reg. 851 (industrial establishments).
- COR 2020 is administered by IHSA; audits are submitted through AuditSoft by the auditor.
- The customer's certification body is accredited by SCC or another IAF MLA signatory.
- People and teams are entered or imported (CSV) into fourss; there is no HRIS integration in this version.

---

## 3. Functional requirements

The **Source** column names the work item that delivers the requirement. A dash means no work item has been written yet; the board's Requirements tab lists those as "no ticket".

### 3.1 Organization, sites and people (ORG)

**Today:** flat teams (`teams`) with members and roles; users with `isTopManagement`. No sites, no job roles, no headcount or hours.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-ORG-01 | Administrators shall maintain sites (name, address, type such as office, plant, construction project or telework, active dates) and areas within a site; registers in this document link to a site and optionally an area. | M | — |
| FR-ORG-02 | Administrators shall maintain job roles (for example welder, supervisor, office worker) and assign each person one or more job roles and a primary site; training requirements (3.11) and hazard exposure (3.12) attach to job roles. | M | — |
| FR-ORG-03 | Administrators shall import people, job roles and sites from CSV with a preview, row-level errors and no partial import. | S | — |
| FR-ORG-04 | The platform shall store the OH&S management system scope (sites, activities, exclusions with justification) as a controlled document linked to clause 4.3. | M | — |
| FR-ORG-05 | The platform shall record hours worked per site and month, separately for employees and contractors, by entry or CSV import, for incident rates (3.19). | M | — |
| FR-ORG-06 | The platform shall store the organization profile used by certification bodies: legal name, WSIB firm and rate group numbers, effective headcount, shifts, sites, sector and OH&S risk complexity (high, medium, low). | S | — |
| FR-ORG-07 | The platform shall maintain contractors (companies) with contacts, WSIB clearance certificate with expiry, insurance certificate with expiry, COR or equivalent status, pre-qualification result and the sites they work at. | S | — |
| FR-ORG-08 | The platform shall maintain a context register (internal and external issues, including the climate change relevance determination required by ISO 45001 Amd 1:2024) and an interested parties register with needs and expectations, each with an owner and review date, linked to clauses 4.1 and 4.2. | M | — |

### 3.2 Actions (ACT)

**Today:** non-conformities have corrective actions (`nc_corrective_actions`: OPEN, APPLIED, VERIFIED, CLOSED, with expected outcome, effectiveness evidence, change requests) and immediate actions (`immediate_actions`, linked to an NC only). Both appear in My tasks.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-ACT-01 | Every register in this document (risk, incident, inspection, legal requirement, gap item, audit finding, management review, MOC, JHSC recommendation, COR question) shall raise actions through one action engine; each action records its source record, owner, due date, priority and status. | M | — |
| FR-ACT-02 | The immediate action model shall accept any parent type (non-conformity, risk, incident, inspection item, management review, legal requirement, gap item), not only non-conformities, keeping one table and one service. | M | WI-2001 |
| FR-ACT-03 | Each action shall carry an optional hierarchy-of-controls level (elimination, substitution, engineering, administrative, PPE); when an action that controls a high risk is administrative or PPE only, a justification is required. | M | — |
| FR-ACT-04 | The platform shall show each user one inbox of their actions, approvals, acknowledgements, reviews and training due, with overdue items first. | M | — |
| FR-ACT-05 | Owners shall request a due date or owner change; the request is approved or rejected by the action's verifier, and every change is kept in history. | M | — |
| FR-ACT-06 | An action shall be verified by a person other than its owner before it is closed; the verifier records the evidence seen. | M | — |

### 3.3 Standards library and clause model (STD)

**Today:** `standards.config.ts` lists, per standard, the required documented information (17 entries for ISO 45001) with a clause number; implementations link documents to those entries. Audit checklist questions carry a free-text `reference`. There is no clause tree.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-STD-01 | The platform shall model standards as data: standard → version (for example ISO 45001:2018 + Amd 1:2024) → clause tree with number, title, parent, order and paraphrased guidance; loading a new standard or version needs no code change. | M | — |
| FR-STD-02 | The platform shall ship ISO 45001:2018 + Amd 1:2024 (clauses 4 to 10 with all sub-clauses) and IHSA COR 2020 (14 elements and their questions, see 3.17) as built-in standards. | M | — |
| FR-STD-03 | Each clause shall list the mandatory documented information it requires, typed *document* (maintained) or *record* (retained); the existing ISO 45001 required documents list is migrated into this model without losing existing links. | M | — |
| FR-STD-04 | Administrators shall define crosswalks between clauses of different standards or versions (ISO 45001 ↔ COR 2020, ISO 45001:2018 ↔ ISO 45001:2027, ISO 45001 ↔ ISO 9001 and ISO 14001 shared clauses); evidence linked to one clause is shown as candidate evidence for its mapped clauses. | S | — |
| FR-STD-05 | When a new version of a standard is loaded, the platform shall produce a transition report: clauses added, removed and renumbered, and the evidence, audit questions and gap items that need re-mapping. | S | — |
| FR-STD-06 | Administrators shall mark each clause applicable or not applicable to the organization's scope with a justification; not-applicable clauses are excluded from coverage, readiness and audit programme counts. | M | — |
| FR-STD-07 | Customers shall be able to paste their licensed text of a clause into a private field that is never exported in shared packs. | C | — |

### 3.4 Compliance monitoring and gap analysis (GAP)

**Today:** standard implementations track the status of each required document (not started, in progress, implemented). There are no clause questions, scores or gap reports.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-GAP-01 | Users shall run a gap assessment against a standard version from a template of questions per clause; the built-in ISO 45001 template has at least one question per sub-clause and covers every mandatory documented information item. | M | — |
| FR-GAP-02 | Each gap item shall record: result on the template's scale, evidence seen (links to documents and records, uploads), people interviewed by role, gap description, recommended action, owner, priority and target date. | M | — |
| FR-GAP-03 | Scoring scales shall be configurable per template; the platform ships two: conformity (conforming, partially conforming, nonconforming, not applicable with justification) and maturity 0 to 4 (not addressed, informal, defined, implemented, effective and improving). | M | — |
| FR-GAP-04 | Each item shall be assessed on two separate questions: *documented* (a process or document exists) and *implemented* (records prove it is used in the last 12 months, configurable). | S | — |
| FR-GAP-05 | The platform shall show results as a percentage per clause and overall, a heat map of clauses by score, and a list of gaps by priority. | M | — |
| FR-GAP-06 | Gap items with a gap shall raise actions (FR-ACT-01) in one step, individually or in bulk. | M | — |
| FR-GAP-07 | A new assessment may be started from a previous one; the platform shows the change per clause between the two. | S | — |
| FR-GAP-08 | The platform shall export the gap report (summary, scores per clause, heat map, gaps, action plan) as PDF and the item list as XLSX. | M | — |
| FR-GAP-09 | A live compliance view shall compute, without running an assessment, each clause's status from system data: required documents approved and not overdue for review, records in the last 12 months, open nonconformities against the clause, and the latest audit result. | S | — |
| FR-GAP-10 | Before a stage 2 or recertification audit the platform shall show a readiness checklist: a full internal audit covering every applicable clause completed, a management review held, at least 3 months of operating records (configurable), and no open major nonconformity. | S | — |

### 3.5 Internal audit (AUD)

**Today:** complete programme, schedule, instance, team, checklist (versioned, questions with a clause `reference`), response, finding (non-conformity, observation, OFI, raising an NC), evidence and report (generated or uploaded). Audit roles, personnel and activity types are configurable.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-AUD-01 | Checklist questions shall link to clauses (FR-STD-01) instead of free text; existing references that match a clause number are converted, others are kept as text. | M | — |
| FR-AUD-02 | The audit programme shall show coverage: each applicable clause and each process or site against the years of the programme, marking audited, planned and not covered; the cycle length is configurable (default 3 years). | M | — |
| FR-AUD-03 | Planning shall be risk-based: the platform suggests audit frequency per process or site from its highest risk rating, recent incidents, legal changes and previous findings, and the planner accepts or overrides with a reason. | S | — |
| FR-AUD-04 | The platform shall warn when an auditor is assigned to audit their own team, process or work, and require a reason to proceed (impartiality). | M | — |
| FR-AUD-05 | The platform shall keep an auditor competence record: training, lead auditor certificates with expiry, audits performed and evaluations; only competent auditors can be assigned as lead (configurable). | S | — |
| FR-AUD-06 | Finding grades shall be configurable and ship with: major nonconformity, minor nonconformity, observation, opportunity for improvement and positive practice; every nonconformity cites a clause or legal requirement, a statement and objective evidence. | M | — |
| FR-AUD-07 | Each checklist response shall record the sample taken: population, sample size, selection method and the record identifiers sampled. | S | — |
| FR-AUD-08 | The audit plan shall record objectives, scope, criteria, method (on site, remote), auditees, worker representative involvement and the consultation of workers on the programme (ISO 45001 5.4). | M | — |
| FR-AUD-09 | The generated audit report shall include objectives, scope, criteria, team, summary conclusion on conformity and effectiveness, findings by grade with evidence, sampling limitations, distribution list (including the JHSC) and follow-up; it is issued as PDF and stored as a record linked to clause 9.2. | M | — |
| FR-AUD-10 | Audit statuses shall include fieldwork complete, report issued, follow-up and closed, and postponed or cancelled with a reason and a new date. | S | — |
| FR-AUD-11 | The same audit engine shall run COR 2020 internal and maintenance audits (3.17) using the COR question set, scoring and verification techniques. | M | — |

### 3.6 Certification audits: initial, surveillance and recertification (CRT)

**Today:** "External" is an audit activity type; standard implementations can be shared with an external auditor through an expiring link. There is no certification cycle.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-CRT-01 | Users shall record each certification held: standard version, certification body, accreditation body, certificate number, scope, sites, issue and expiry dates, and status (active, suspended, withdrawn, expired). | M | — |
| FR-CRT-02 | The platform shall build the certification cycle calendar from the certificate: stage 1, stage 2, surveillance 1 and 2 (within 12 months of the previous audit and at least once every calendar year), and recertification before expiry; dates can be adjusted, and audits are planned from it. | M | — |
| FR-CRT-03 | Each certification audit shall have a preparation checklist generated from its type: for surveillance, internal audits and management review since the last audit, status of previous certification body findings, changes, objectives progress, complaints and the use of marks; for recertification, the full evidence pack and performance over the cycle. | M | — |
| FR-CRT-04 | Users shall record certification body findings with the body's reference number, grade, clause, statement, response deadline and evidence deadline (configurable per certification body; defaults: root cause and plan in 30 days, evidence in 90 days for a major nonconformity) **(proposed)**; findings raise non-conformities and actions. | M | — |
| FR-CRT-05 | Each certification body finding shall track the body's acceptance: response submitted, accepted, rejected, verified closed. | M | — |
| FR-CRT-06 | The platform shall assemble the evidence pack for an audit (3.16, FR-EVD-05) and share it with the certification body auditor through an expiring, read-only link. | M | — |
| FR-CRT-07 | The platform shall store the certification body's audit reports and certificates as records linked to the certification and show findings trends across the cycle. | S | — |
| FR-CRT-08 | The platform shall show, from the organization profile (FR-ORG-06), the indicative audit duration per IAF MD 5 so the customer can sanity-check quotations. | C | — |

### 3.7 Document control (DOC)

**Today:** documents with versions and statuses, approval strategies (reviewers and approvers, ordering, due days), change requests, acknowledgements, comments, templates, drafts, obsolete marking, a SuperDoc editor, and a `dueDate` that, when passed, automatically creates a new pending version. Version compare exists in the dashboard.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-DOC-01 | Each document shall have a review frequency (months, default 12) and a next review date computed from the last approval or review; the existing `dueDate` behaviour becomes this next review date. | M | — |
| FR-DOC-02 | A periodic review shall be completed in one of two ways: *reviewed, no change* (records reviewer, date and comment, keeps the version and resets the next review date) or *revise* (starts a new version through change control). | M | — |
| FR-DOC-03 | A review report shall list documents due for review in the next 30, 60, 90 and 180 days and overdue, by owner and site. | M | — |
| FR-DOC-04 | Documents shall link to the clauses they satisfy (FR-EVD-01) and carry type (policy, procedure, work instruction, form, plan, record, external), owner, confidentiality, distribution (roles, sites), retention period and disposition method. | M | — |
| FR-DOC-05 | External documents (legislation, standards, manufacturer manuals, safety data sheets) shall record the issuer, source URL, edition date and last-checked date, and be included in reviews. | M | — |
| FR-DOC-06 | Each new version shall record the reason for change and a change summary; the platform shows a redline between any two versions of editor-based documents. | M | — |
| FR-DOC-07 | Approval of a version that requires acknowledgement shall assign read-and-acknowledge to the distribution audience with a due date; re-acknowledgement is triggered by a major revision only; the version can carry an optional quiz with a pass mark. | M | — |
| FR-DOC-08 | Acknowledgement completion shall be reported per document, role and site, and acknowledgements count as awareness records (clause 7.3). | M | — |
| FR-DOC-09 | Approving a version marked "training required" shall create training assignments (3.11) for the affected job roles. | S | — |
| FR-DOC-10 | A document master list (ID, title, type, version, status, owner, effective date, next review) shall be exportable as XLSX and PDF. | M | — |
| FR-DOC-11 | Records (retained documented information) shall be protected from change after approval; corrections create a new record version with a reason. | M | — |
| FR-DOC-12 | The platform shall enforce retention: records past their retention date are listed for disposition, and disposal is recorded; a legal hold prevents disposal. | S | — |
| FR-DOC-13 | OHSA-required policies (OH&S policy, workplace violence policy, workplace harassment policy) shall be flagged as requiring annual review and posting (OHSA s.25(2)(j)–(k), s.32.0.1, s.32.0.7); their review status feeds the legal register and COR element 1. | M | — |

### 3.8 Nonconformity, corrective action and effectiveness (CAPA)

**Today:** non-conformities with categories and custom fields, root cause analysis (5 whys, cause and effect, fishbone), investigations, corrective actions with expected outcome, applied and verified states, effectiveness evidence files and change requests.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-CAPA-01 | Non-conformities shall record their source (internal audit, certification body audit, COR audit, inspection, incident, worker report, legal evaluation, management review, complaint, regulator order) and the clause and legal requirement they breach. | M | — |
| FR-CAPA-02 | Each corrective action shall define, when planned, its effectiveness criteria and an effectiveness check date (default by severity: 30, 60 or 90 days) **(proposed)**. | M | — |
| FR-CAPA-03 | Verification shall be two steps: implementation verified (done as planned, with evidence) and effectiveness verified at the check date (criteria met, no recurrence), each by someone other than the action owner. | M | — |
| FR-CAPA-04 | An effectiveness check that fails shall reopen the non-conformity, keep the failed check in history, and require a revised root cause analysis or new actions. | M | — |
| FR-CAPA-05 | The non-conformity shall record whether similar nonconformities exist or could occur elsewhere, and which risk assessments were reviewed as a result (link to 3.12). | M | — |
| FR-CAPA-06 | Investigations and root cause analyses shall record the workers and worker representatives who took part. | M | — |
| FR-CAPA-07 | Causes shall be coded with a configurable category list (people, method, equipment, materials, environment, management) so causes can be trended. | S | — |
| FR-CAPA-08 | Regulator orders (MLITSD) shall be recorded with order number, inspector, issue date and compliance date, and their compliance date drives reminders. | M | — |
| FR-CAPA-09 | The platform shall report CAPA KPIs: overdue actions and ageing, average days to close by severity, percentage effective at first check, reopen rate, recurrence of the same cause, and percentage of actions at higher-order controls. | S | — |
| FR-CAPA-10 | The platform shall flag a possible recurrence when a new non-conformity matches an earlier one by clause, cause category and site within 12 months. | S | — |

### 3.9 Legal and other requirements, and evaluation of compliance (LEG)

**Today:** nothing beyond the required-document entries for clauses 6.1.3 and 9.1.2.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-LEG-01 | The platform shall keep a legal register of instruments (jurisdiction federal, Ontario or municipal; type act, regulation, code, standard, permit, order, contract, collective agreement, corporate standard; title; citation; source URL; version or effective date) and, under each, the individual requirements (section, plain-language summary, topic). | M | — |
| FR-LEG-02 | Each requirement shall record applicability (applicable, partly, not applicable with rationale), the sites, areas and job roles it applies to, owner, how it is complied with, evidence expected, linked hazards, documents, training and controls. | M | — |
| FR-LEG-03 | The platform shall ship a starter Ontario pack (OHSA and the regulations listed in section 6.2) as instruments with requirement summaries that the customer reviews and accepts row by row; nothing in the pack is applicable until accepted. | M | — |
| FR-LEG-04 | Each requirement shall have an evaluation method (inspection, record review, monitoring, interview) and frequency; evaluations record date, evaluator, result (compliant, partly compliant, non-compliant, not evaluated), evidence and comment, and a non-compliant result raises a non-conformity. | M | — |
| FR-LEG-05 | The register shall show compliance status per requirement, site and instrument, with evaluations due and overdue, and export as XLSX and PDF. | M | — |
| FR-LEG-06 | Users shall log legislative changes (source, instrument, summary, publication and effective dates) and process them: assess applicability, list the affected register rows, documents, training, risk assessments and checklists, raise actions, communicate to the JHSC and workers, close; statuses new, under review, actions open, implemented, not applicable. | M | — |
| FR-LEG-07 | The platform shall find what a change affects: every document, training requirement, risk assessment, inspection template and checklist question linked to the changed requirement. | S | — |
| FR-LEG-08 | The platform shall check configured sources (e-Laws pages of registered instruments, the Ontario Regulatory Registry, MLITSD news) on a schedule and create a legislative change for review when a monitored page changes **(proposed)**. | C | — |
| FR-LEG-09 | Legislative changes and the latest compliance evaluation results shall be available as management review inputs (3.10). | M | — |
| FR-LEG-10 | The platform shall keep a posting checklist per workplace (OHSA and the ministry poster, OH&S policy, violence and harassment policies, JHSC member names, WSIB Form 82, ESA poster, ministry orders, first aider list, washroom cleaning records) with physical or electronic posting evidence; it feeds COR legislated questions 13.5 and 13.6. | M | — |

### 3.10 Management review (MR)

**Today:** nothing in the backend (leftover dashboard types only); users carry an `isTopManagement` flag.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-MR-01 | Users shall schedule management reviews (at least annually; frequency configurable), with period covered, attendees and the top management members who must attend. | M | — |
| FR-MR-02 | The agenda shall be generated from every required ISO 45001 9.3 input (previous actions; changes in issues, interested parties, legal requirements and risks and opportunities; policy and objectives; OH&S performance including incidents, nonconformities, corrective actions, monitoring results, compliance evaluation, audit results, worker consultation and participation, risks and opportunities; resources; communications with interested parties; improvement opportunities), and each input is pre-filled with data from fourss for the period. | M | — |
| FR-MR-03 | The record shall hold a discussion note and conclusion per input, and the required outputs: suitability, adequacy and effectiveness of the system; improvement opportunities; needed changes; resources; actions; integration with business processes; implications for strategic direction. | M | — |
| FR-MR-04 | A management review cannot be approved while any required input has no conclusion. | M | — |
| FR-MR-05 | Decisions shall raise actions (FR-ACT-01) with owner and due date; open actions from previous reviews appear as the first input of the next one. | M | — |
| FR-MR-06 | Minutes shall be approved by top management and issued as a PDF record linked to clause 9.3 and COR element 14; the platform records how the outputs were communicated to workers (for example JHSC, posting). | M | — |
| FR-MR-07 | Attendance shall be recorded; the platform warns when no top management member attended. | S | — |

### 3.11 Training and competence (TRN)

**Today:** user competency endpoints return an empty list. Document acknowledgements exist.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-TRN-01 | Administrators shall maintain a course and qualification catalogue: name, type (course, certificate, licence, on-the-job sign-off, toolbox talk), provider, legal requirement link, validity period, refresher course, grace period and whether an assessment is required. | M | — |
| FR-TRN-02 | Required training shall be defined per job role, site or hazard; a person's requirements are the union of their job roles, sites and hazard exposures, with exemptions recorded with a reason. | M | — |
| FR-TRN-03 | Training records shall store person, course, date, provider or instructor, delivery mode, result, certificate number, certificate file, expiry date and the course version. | M | — |
| FR-TRN-04 | The training matrix shall show people against required items with status: not required, required, scheduled, completed and valid, expiring within N days, expired, exempt; filter by site, team, job role and course; export XLSX. | M | — |
| FR-TRN-05 | The platform shall remind the person and their supervisor before expiry (default 60, 30 and 7 days) and on expiry, and escalate overdue mandatory training to the site owner. | M | — |
| FR-TRN-06 | Training sessions shall record attendance in bulk, with sign-in by the attendee (on a shared device or own phone) and the trainer's sign-off. | S | — |
| FR-TRN-07 | Training effectiveness shall be evaluated per course with a configurable method (test score, observed competence sign-off by a supervisor, follow-up after N days), and the result stored on the record. | S | — |
| FR-TRN-08 | The platform shall ship the Ontario mandatory items in section 6.5 with their rules: worker awareness (as soon as practicable) and supervisor awareness (within one week of becoming a supervisor) under O. Reg. 297/13; working at heights (CPO-approved provider, valid 3 years, refresher); JHSC certification parts one and two with a refresher every 3 years; WHMIS with an annual review; first aid (basic or intermediate by workers per shift, valid 3 years); workplace violence and harassment; naloxone kit custodian; confined space roles. | M | — |
| FR-TRN-09 | Users shall print or send proof of a person's awareness and working at heights training on request, including up to 6 months after they leave (O. Reg. 297/13). | S | — |
| FR-TRN-10 | Toolbox talks and safety alerts shall be recorded with topic, presenter, attendees, linked hazards or incidents, and count as awareness and communication records (clauses 7.3, 7.4). | M | — |
| FR-TRN-11 | Contractor workers' training certificates shall be uploadable by the contractor company and checked against the requirements of the sites they work at. | C | — |

### 3.12 Hazard identification and risk assessment (RSK)

**Today:** nothing in fourss. The 4es application (`4es_backend/src/risk`, `src/hazard`; `4es_dashboard/src/components/risks`, `hazards`) has a working module: configurable matrices of factors and scales, ranges with colours, a threshold and a review period; activities; risk types; risk assessments with risks, causes, effects, initial and residual scores; action items with evidence and verification; hazards and hazard types linked to assessments. It is ported first (WI-2001) and extended by later items.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-RSK-01 | Administrators shall configure risk matrices: two or more factors (for example likelihood and severity) each with a numbered scale of named levels, a weight per factor, two or more risk levels (name, colour) with score bands, an action threshold and a review period (monthly, quarterly, yearly); a matrix in use by an assessment cannot be changed or deleted. | M | WI-2001 |
| FR-RSK-02 | The platform shall ship a default 5 × 5 likelihood × severity matrix with four levels (low, medium, high, critical) and their bands **(proposed)**, editable until first use. | M | WI-2001 |
| FR-RSK-03 | Users shall create risk assessments with name, activity, assessment date, matrix, risk type, owning team and linked hazards, and list them with search and filters by activity, team and risk type. | M | WI-2001 |
| FR-RSK-04 | Each assessment shall contain risks with name, causes, effects, an initial score and a residual score, each scored by choosing one level per matrix factor; the API computes the score from the chosen levels and weights, and refuses incomplete or invalid choices. | M | WI-2001 |
| FR-RSK-05 | Each score shall show its risk level and colour from the matrix bands, the level chosen for each factor and the calculation, and warn when the score is at or above the action threshold. | M | WI-2001 |
| FR-RSK-06 | Users shall add actions to a risk with owner, due date, evidence and comments; actions go open, ready for verification, verified or rejected, and appear in My tasks. | M | WI-2001 |
| FR-RSK-07 | Risk status shall be open or monitored; a monitored risk's scores are read-only until it is reopened. | M | WI-2001 |
| FR-RSK-08 | Users shall maintain a hazard register (name, hazard type, description, owning team) and link hazards to risk assessments from either side. | M | WI-2001 |
| FR-RSK-09 | Each assessment shall have a next review date from its matrix's review period, shown in the list and offered as a reminder anchor. | M | WI-2001 |
| FR-RSK-10 | Risk assessments, risks, matrices and actions shall record history and send in-app and email notifications to the owning team, assignees and verifiers. | M | WI-2001 |
| FR-RSK-11 | Hazard types shall ship with the ISO 45001 6.1.2.1 categories: physical, chemical, biological, ergonomic, psychosocial (workload, hours, harassment, violence, isolation), safety and mechanical, electrical, environmental including climate-related (heat, extreme weather, smoke). | M | — |
| FR-RSK-12 | Each risk shall record existing controls, each tagged with a hierarchy-of-controls level, and be scored three times: inherent (no controls), current (existing controls) and residual (after planned actions). | M | — |
| FR-RSK-13 | Each risk shall record who is exposed (workers, contractors, visitors, public; count), the activity type (routine, non-routine, emergency), the site and area, the legal requirements that apply, and the workers who took part in the assessment. | M | — |
| FR-RSK-14 | A risk assessment shall follow draft, under review, approved, review due, under revision and superseded, with an approver; an approved assessment changes only through a new revision that keeps the previous one. | M | — |
| FR-RSK-15 | The platform shall prompt a review of the linked risk assessments after an incident, a non-conformity, a legislative change, a management of change, a new safety data sheet or a work refusal that involves the same hazard, site or activity, and log the trigger. | S | — |
| FR-RSK-16 | Users shall build job hazard analyses (task, steps, hazards per step, controls per step, PPE, permits, required competence), prepared with workers and signed by the crew, versioned like documents. | M | — |
| FR-RSK-17 | Supervisors shall complete a field-level hazard assessment on a phone before a task, from a template, with crew signatures; identified hazards that are not controlled raise actions. | S | — |
| FR-RSK-18 | Users shall run management of change: request, screening, risk assessment, worker consultation, approval by risk level, pre-start checks (documents, training, legal register, emergency plan updated; in Ontario, a pre-start health and safety review under Reg. 851 s.7 where triggered), implementation and post-implementation review. | M | — |
| FR-RSK-19 | The platform shall keep an OH&S opportunities register (opportunity, benefit, owner, action, status), linked to clause 6.1.2.3. | S | — |
| FR-RSK-20 | The platform shall show the risk register as a heat map of current and residual risk by site and hazard type, and export the register as XLSX and PDF. | M | — |
| FR-RSK-21 | Ontario workplace violence risk assessments shall be supported as an assessment type that must be reassessed as often as necessary, with results reported to the JHSC (OHSA s.32.0.3). | M | — |

### 3.13 Workplace inspections (INS)

**Today:** the audit checklist engine (sections, questions, responses) and checklist-type documents exist; there are no scheduled inspections.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-INS-01 | Administrators shall build inspection templates (sections, items, answer types OK, deficient, not applicable, number, text, photo, signature; guidance; required items), versioned, linked to sites, areas, equipment types and clauses. | M | — |
| FR-INS-02 | The platform shall ship starter templates: general workplace, JHSC monthly, ladders, fall protection, first aid kit, eyewash, fire extinguisher, forklift pre-use, electrical, office and telework. | S | — |
| FR-INS-03 | Inspections shall be scheduled by template, site and area with a recurrence; due and overdue inspections appear on the inspector's inbox and the schedule. | M | — |
| FR-INS-04 | Inspectors shall complete an inspection on a phone: item results, findings, photos with annotations, time stamp, risk rating of each deficiency and the immediate correction taken; deficient items raise actions. | M | — |
| FR-INS-05 | An inspection shall follow scheduled, in progress, submitted, reviewed, actions open and closed, and be signed by the inspector and the reviewer. | M | — |
| FR-INS-06 | JHSC monthly inspections shall record the inspecting member, the part of the workplace inspected, and track that every part of the workplace is inspected at least once a year (OHSA s.9(23)–(28); the same rule applies to a health and safety representative under s.8(6)–(7)). | M | — |
| FR-INS-07 | Inspection completion rate, deficiencies by category and time to close shall be reported per site. | S | — |
| FR-INS-08 | Users shall keep an equipment register (item, type, site, serial, inspection and calibration intervals) whose due inspections and calibrations are scheduled and reminded (clause 9.1.1, COR element 7). | S | — |
| FR-INS-09 | Inspections shall be fillable offline on a phone and synchronized later, showing what has not been synchronized. | C | — |

### 3.14 Incidents and investigations (INC)

**Today:** non-conformities have investigations, root cause analysis and corrective actions that incidents can reuse. There is no incident record.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-INC-01 | Any user shall report an incident, near miss or hazard from a phone in under two minutes (type, date and time, site and area, description, people involved, photos), optionally without their name for hazard reports. | M | — |
| FR-INC-02 | Incident types shall include first aid, medical aid, lost time, critical injury, fatality, occupational illness, near miss, dangerous occurrence, property damage, environmental, workplace violence and harassment; each incident records actual and potential severity. | M | — |
| FR-INC-03 | On classification the platform shall apply the Ontario reporting rules in section 6.3 and show what must be reported, to whom and by when, with a countdown: death or critical injury (immediate notice to an inspector, the JHSC or representative and the union; written report to a Director within 48 hours; scene preserved until an inspector permits), disabling injury or medical attention (written notice to the JHSC or representative and the union within 4 days), occupational illness (to a Director, the JHSC or representative and the union within 4 days), prescribed incidents under s.53 such as a fall of 3 m or more or an arrested fall (within 2 days, even without injury), an engineer's opinion where required (within 14 days), and WSIB Form 7 (received by WSIB within 3 business days of learning of the injury). | M | — |
| FR-INC-04 | The reporting rules shall be data (trigger conditions, recipients, deadline, content), editable by administrators, so a change in the law changes the rule, not the code. | M | — |
| FR-INC-05 | Investigations shall record the team (including a worker member of the JHSC or the representative where required), witness statements, a timeline, evidence, root cause analysis (the existing methods), causes and corrective actions through the CAPA flow (3.8). | M | — |
| FR-INC-06 | Injury details (body part, nature, mechanism, treatment, days lost, restricted days, return to work) shall be visible only to roles with the injury-data permission. | M | — |
| FR-INC-07 | The platform shall capture the WSIB Form 7 data set and its triggers (health care beyond first aid, time lost beyond the day of injury, reduced pay, modified work at regular pay for more than 7 calendar days), produce it as a printable summary for entry into WSIB's form, and record when it was submitted and when the worker received a copy [verify the worker copy rule]. | S | — |
| FR-INC-08 | Closing an incident shall require: investigation complete, causes recorded, actions raised or a reason none are needed, linked risk assessments reviewed (FR-RSK-15), and lessons learned communicated (toolbox talk, alert or acknowledgement). | M | — |
| FR-INC-09 | Work refusals (OHSA s.43) shall be recorded with the stages of the refusal, the people involved, the investigation and the outcome. | S | — |
| FR-INC-11 | Copies of the regulatory notices and reports, and the JHSC, representative and union copies, shall be stored on the incident and kept at least 3 years (O. Reg. 420/21 s.6); a scene-hold flag on a critical injury warns users not to disturb the scene until it is released. | M | — |
| FR-INC-12 | First aid treatments shall be logged (date, person, injury, treatment, first aider) and analysed as COR element 12 requires. | M | — |
| FR-INC-10 | The reporter shall see the status of their report and the actions taken. | S | — |

### 3.15 Reminders and escalation (RMD)

**Today:** reminder rules (source, anchor date, days before or after, recipients, statuses) evaluated daily at 08:00 UTC and sent by email once per anchor day, for audit instances, non-conformities, corrective actions, immediate actions and documents.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-RMD-01 | Every due date introduced by this document shall be a reminder anchor: action due, effectiveness check, document review, risk assessment review, legal evaluation, legislative change effective date, management review, inspection due, training expiry, certification audit, certification body finding deadlines, COR maintenance audit and submission deadlines, regulatory reporting deadlines, contractor certificate expiry, equipment inspection and calibration. | M | — |
| FR-RMD-02 | The platform shall ship a default rule set covering every anchor in FR-RMD-01 **(proposed defaults in section 9)**, editable by administrators. | M | — |
| FR-RMD-03 | Reminders shall be delivered both in-app and by email, and users can choose a daily digest instead of single emails. | M | — |
| FR-RMD-04 | Escalation rules shall notify the owner's manager or the site owner when an item is overdue by N days, and top management when overdue by M days. | M | — |
| FR-RMD-05 | Regulatory reporting deadlines (FR-INC-03) shall be reminded in hours, not days, and immediately on classification. | M | — |
| FR-RMD-06 | A compliance calendar shall show every upcoming dated obligation by month and site, and be subscribable as an iCalendar feed. | S | — |
| FR-RMD-07 | Administrators shall see which reminders were sent, to whom and when. | S | — |

### 3.16 Evidence linked to clauses (EVD)

**Today:** standard implementations link documents to required-document entries; audit findings have evidence; non-conformities have a free-text requirements field.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-EVD-01 | Any record (document, document version, audit, finding, gap item, risk assessment, legal evaluation, training record, inspection, incident, management review, consultation record, file) shall be linkable to one or more clauses of one or more standard versions, with an optional note. | M | — |
| FR-EVD-02 | Default mapping rules shall link records by type (for example management reviews → 9.3, incidents → 10.2, training records → 7.2, legal evaluations → 9.1.2, internal audits → 9.2, inspections → 9.1.1, risk assessments → 6.1.2); administrators can edit the rules. | M | — |
| FR-EVD-03 | The evidence binder shall show, per clause: the controlling documents, the records that prove it with their dates, the owner, the latest internal audit result and open nonconformities, and flag clauses with no evidence in the last 12 months (configurable). | M | — |
| FR-EVD-04 | Evidence linked to a clause shall show as candidate evidence for crosswalked clauses (FR-STD-04), so one record can serve ISO 45001 and COR 2020. | S | — |
| FR-EVD-05 | Users shall export an evidence pack by standard, clauses or COR elements, sites and date range, as a ZIP with an indexed PDF cover listing every item per clause. | M | — |
| FR-EVD-06 | The existing external share link shall share an evidence pack read-only, with expiry, watermarking and an access log. | M | — |
| FR-EVD-07 | Links shall be versioned: a link to a document version stays on that version; a link to the document follows the current approved version. | M | — |

### 3.17 COR 2020 certification and maintenance in Ontario (COR)

**Today:** nothing. Facts used here are from the IHSA COR 2020 Program Guideline v1.1 (May 2025), Audit Tool v2.0 (Oct 2022) and Audit Handbook (section 6.1).

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-COR-01 | The platform shall load COR 2020 as a standard (FR-STD-02): 14 elements, their sub-elements and questions, each question with points possible, scoring type (all or nothing, or partial), verification techniques (documentation, interview, observation, or two of them as split cells) and the legislated-question flag; 554 points in total. | M | — |
| FR-COR-02 | The COR programme record shall hold: WSIB account, registration date, senior management representative, trained internal auditors and their IHSA courses (COR Essentials, Basic Auditing Principles, COR Internal Auditor, Introduction to Hazard and Risk Management) with dates, certificate date (anniversary date), status (registered, initial internal audit submitted, under IHSA review, external audit, certified, pending, lost) and current cycle year. | M | — |
| FR-COR-03 | The platform shall build the COR calendar from the anniversary date: maintenance internal audit in years 2 and 3 submitted at least 60 days before the anniversary; letter of good standing expected; "pending" status if no letter 30 days after the anniversary; certification lost if no letter 90 days after; recertification external audit recommended 60 to 90 days before the anniversary in year 4; each with reminders and escalation (FR-RMD-01). | M | — |
| FR-COR-04 | Before the initial internal audit the platform shall check eligibility: the OH&S management system in place for at least 12 months, at least one trained full-time internal auditor, and the senior management representative trained. | S | — |
| FR-COR-05 | The audit engine (FR-AUD-11) shall run COR audits per question: documentation, interview and observation scores separately where the question splits them, auditor notes, and N/A entered as full score with a justification. | M | — |
| FR-COR-06 | The platform shall plan the COR interview sample from headcount using the IHSA interview ratio table (for example 1 to 10 employees: 2 managers or supervisors and 5 workers; over 200: 6 and 24) and the site observation sample from the number of active sites (for example 3 to 4 sites: at least 2; 9 to 30: at least one third), always adding the main office or shop. | M | — |
| FR-COR-07 | Interviews shall be recorded one by one (role, manager or worker, date, answers per question) without storing the interviewee's name in exported packs; interview questions score from the share of positive answers (at least 51% for all-or-nothing questions; at least 51% earns 1 point and at least 75% full marks for partial questions). | M | — |
| FR-COR-08 | The platform shall score each element and the whole audit, and show pass or fail against the IHSA benchmarks: at least 80% overall, at least 65% on every element, and 100% on every legislated question; any failed legislated question is shown in red on the element and the summary. | M | — |
| FR-COR-09 | Every records-based question shall require evidence created in the 12 months before submission and at least three consecutive samples; the platform shows which questions lack enough samples. | M | — |
| FR-COR-10 | Evidence shall be tagged to COR question numbers (FR-EVD-01) and the auditor notes of each question list the cross-referenced documents by title and page, as the IHSA reviewer only considers cross-referenced evidence. | M | — |
| FR-COR-11 | A COR readiness board shall show, from live data and before any audit, the projected score per element and overall, failed or at-risk legislated questions, records missing or older than 12 months, overdue inspections, expired legislated training and corrective actions open over 30 days, by site. | M | — |
| FR-COR-12 | The readiness board shall list the actions that would add the most points ("what moves the needle"), ranked by points gained per item. | S | — |
| FR-COR-13 | The platform shall export a COR audit as an AuditSoft-ready package: scores and auditor notes per question in the tool's order, and the evidence files named and indexed by question number, for the internal auditor to enter in AuditSoft. | M | — |
| FR-COR-14 | Corrective action plans from IHSA reviews and failed maintenance audits shall be recorded with the IHSA deadline (for example deficiencies corrected within 90 days after the anniversary; external re-audit within 6 months) and tracked to closure through the action engine. | M | — |
| FR-COR-15 | The platform shall record IHSA spot checks and their corrective actions (due within 90 days). | S | — |
| FR-COR-16 | The audit summary report shall be generated per IHSA's structure: organization description (employees, workplaces, interviews), significant positives, strengths and improvement areas per element, and a recommended corrective action plan. | S | — |
| FR-COR-17 | The platform shall crosswalk COR 2020 questions to ISO 45001 clauses (FR-STD-04), so a customer holding or pursuing both uses one evidence set, and shall support the IHSA ISO 45001 equivalency path by assembling the equivalency documents (certificate, latest certification body report covering Ontario operations). | S | — |
| FR-COR-18 | The platform shall record personnel changes of the senior management representative or the internal auditor and remind the user to train a replacement and notify IHSA. | S | — |

### 3.18 Other COR elements: contractors, rules, PPE, maintenance, emergencies (OPS)

COR scores elements the customer's list does not name. Without them COR cannot pass. They reuse the registers above.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-OPS-01 | Contractor management (COR element 4, ISO 8.1.4): prequalification questionnaire and criteria, approved contractor list, contractor hazard assessments, site orientation records, monitoring inspections and post-job evaluations, built on FR-ORG-07. | M | — |
| FR-OPS-02 | Company rules (COR element 5): a rulebook (general and site-specific) issued with acknowledgement, and a progressive discipline log showing consistent enforcement, including for managers, with restricted access. | M | — |
| FR-OPS-03 | PPE (COR element 6): a PPE requirement matrix by task and hazard, issue log per person, fit test records, and PPE inspections (legislated question 6.8) through the inspection module. | M | — |
| FR-OPS-04 | Preventive maintenance (COR element 7): equipment inventory (owned, leased, rented), maintenance schedules from manufacturer and legal requirements, work orders with corrective actions, maintainer qualifications, and out-of-service tagging of overdue or defective items, built on FR-INS-08. | M | — |
| FR-OPS-05 | Emergency preparedness (COR element 11, ISO 8.2): emergency response plans linked to the hazards they answer, roles and contacts, emergency equipment register with inspections (fire extinguishers monthly, first aid boxes quarterly, AED quarterly where required), first aider roster per shift with certificate validity, drills with debriefs and actions, and an annual plan review. | M | — |
| FR-OPS-06 | The annual all-employee OH&S meeting led by senior management (COR 8.2) shall be recorded with agenda, attendance, minutes and worker input. | M | — |
| FR-OPS-07 | The platform shall keep an OH&S objectives register (objective, measure, target, owner, plan, due date, progress) linked to clause 6.2 and COR element 14, with progress feeding management review. | M | — |

### 3.19 Worker consultation, participation and the JHSC (WRK)

**Today:** nothing specific.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-WRK-01 | The platform shall keep the JHSC (or health and safety representative) per workplace: members, worker or management side, certified members with certification and refresher dates, co-chairs, and the posted member list. | M | — |
| FR-WRK-02 | JHSC meetings shall be scheduled at least every 3 months (configurable), in person or virtual, with agenda, attendance, minutes approval and posting. | M | — |
| FR-WRK-03 | JHSC written recommendations shall be recorded and the employer's written response tracked against the 21-day deadline (OHSA s.9(20)–(21)), with the response and timetable stored. | M | — |
| FR-WRK-04 | Any record (policy, document, risk assessment, audit programme, MOC, objective, investigation, training needs) shall accept a consultation record: topic, ISO 45001 5.4 item, method (meeting, survey, toolbox talk, committee), participants with a non-managerial flag, input received and response. | M | — |
| FR-WRK-05 | The platform shall report the share of risk assessments, job hazard analyses, investigations and MOCs that record worker participation. | S | — |
| FR-WRK-06 | Workers shall make suggestions and raise concerns (named or anonymous) and see the response. | S | — |

### 3.20 KPIs, dashboards and reports (KPI)

**Today:** counts per team; no OH&S dashboard.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-KPI-01 | The platform shall compute lagging indicators per site and period: total recordable and lost time injury frequency with a stated hours base (default 200,000) **(proposed)**, severity rate, first aid cases, WSIB claims, fatalities. | M | — |
| FR-KPI-02 | The platform shall compute leading indicators: near misses reported, hazards reported and closed, inspections completed on time, training compliance, toolbox talks held, CAPA on time and effective, JHSC recommendations answered on time, audits completed against plan, drills completed, share of controls at higher levels of the hierarchy. | M | — |
| FR-KPI-03 | KPIs shall have targets linked to objectives (FR-OPS-07) and show 12-month trends and year-over-year comparison, as COR element 12 requires. | M | — |
| FR-KPI-04 | An OH&S dashboard shall show, per role: readiness (ISO 45001 and COR), overdue items, incidents, KPIs and upcoming obligations. | M | — |
| FR-KPI-05 | Every register shall export to XLSX and every report to PDF. | M | — |

### 3.21 AI assistants (AI)

**Today:** an agent helper drives the dashboard with procedure guides for audit programmes, non-conformities and integrations; documents are indexed as text for AI.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-AI-01 | The AI shall suggest the clauses and COR questions a record or uploaded document provides evidence for, with the passage it relied on; a person accepts or rejects each suggestion. | S | — |
| FR-AI-02 | A readiness scan shall read the customer's uploaded OH&S manual, procedures and records and draft a gap assessment (FR-GAP-01): per clause, documented and implemented findings with page citations, for a person to review. | S | — |
| FR-AI-03 | The AI shall draft the management review inputs (FR-MR-02) from the period's data, citing the records behind every statement. | S | — |
| FR-AI-04 | The AI shall suggest hazards and controls for a job hazard analysis step, ordered by the hierarchy of controls. | C | — |
| FR-AI-05 | The AI shall read an uploaded legal or contractual document and extract obligations with section citations as draft legal register rows. | C | — |
| FR-AI-06 | The AI shall summarize what changed between two document versions and draft acknowledgement quiz questions. | C | — |
| FR-AI-07 | The AI shall turn a spoken or typed incident account into a draft incident report and list missing required fields. | C | — |
| FR-AI-08 | The agent helper shall have procedure guides for every new module in this document. | S | — |

### 3.22 Anticipated: ISO 45001 revision (FUT)

The ISO/DIS 45001 ballot closed on 8 September 2026; publication is expected in 2027 with a transition period. The draft adds work-related well-being, a clause on planning of changes (6.3), occupational health (8.1.3) and return to work (8.1.4), and merges 10.1 and 10.3. These are tracked here and not built until the text is final.

| ID | Requirement | Pri | Source |
|---|---|---|---|
| FR-FUT-01 | When ISO 45001:2027 is published, it shall be loaded as a new version with a crosswalk from 2018 (FR-STD-05), and the transition report shall drive the customer's transition plan. | C | — |
| FR-FUT-02 | Return-to-work case management (case, restrictions, modified work, dates) linked to incidents. | C | — |
| FR-FUT-03 | Psychosocial and well-being survey indices as hazard assessment inputs (ISO 45003). | C | — |

---

## 4. Non-functional requirements

### 4.1 Security and access (SEC)

| ID | Requirement | Pri |
|---|---|---|
| NFR-SEC-01 | Every new endpoint shall declare a permission with `@hasPermission`; new modules add their permission subjects and module labels in English, French and Arabic. | M |
| NFR-SEC-02 | Lists, details, exports and reminders shall return only records of teams the user holds the permission through. | M |
| NFR-SEC-03 | Injury and medical details, harassment investigation files and discipline records shall need a separate permission, be excluded from shared packs, and have their access logged. | M |
| NFR-SEC-04 | External share links shall expire (default 30 days, maximum 180), be revocable, be watermarked with the recipient, and log every access. | M |
| NFR-SEC-05 | Uploaded files shall be checked for type and size; executable content is refused. | M |

### 4.2 Audit trail and records (OBS)

| ID | Requirement | Pri |
|---|---|---|
| NFR-OBS-01 | Every create, update, status change and delete on records in this document shall be recorded with actor, time and changed fields through the existing history module (`@TrackChanges`). | M |
| NFR-OBS-02 | Approvals, acknowledgements, sign-offs and signatures shall store signer, time and the version signed, and cannot be edited. | M |
| NFR-OBS-03 | Deletes are soft; only an administrator purge removes data, and records under retention or legal hold cannot be purged. | M |

### 4.3 Usability, language and devices (USE)

| ID | Requirement | Pri |
|---|---|---|
| NFR-USE-01 | Every new screen shall be translated into English, French and Arabic (right to left), and the locale check in the dashboard build passes. | M |
| NFR-USE-02 | Incident and hazard reports, inspections, field-level hazard assessments, toolbox talk sign-in and acknowledgements shall be usable on a 375 px wide phone screen. | M |
| NFR-USE-03 | Screens shall meet WCAG 2.1 AA for contrast, keyboard use and labels (AODA). | S |
| NFR-USE-04 | Dates shall be shown in the site's time zone (default America/Toronto) and deadlines counted in that time zone; business-day deadlines skip weekends and Ontario statutory holidays. | M |

### 4.4 Performance and capacity (PERF)

| ID | Requirement | Pri |
|---|---|---|
| NFR-PERF-01 | Lists of up to 10,000 records shall load the first page in under 1.5 s at the 95th percentile. | S |
| NFR-PERF-02 | The readiness board and evidence binder shall compute in under 5 s for 50 sites, 2,000 people and 100,000 records. | S |
| NFR-PERF-03 | An evidence pack of up to 2 GB shall be generated in the background and the user notified when ready. | M |

### 4.5 Data residency, privacy and AI (PRV)

| ID | Requirement | Pri |
|---|---|---|
| NFR-PRV-01 | Data and files shall be stored in Canada when the customer requires it **(proposed: required)**. | S |
| NFR-PRV-02 | AI features shall be switchable off per installation; every AI call shall be logged (feature, user, time, model) and no customer data shall be used to train models. | M |
| NFR-PRV-03 | Personal health information shall be minimized: only the fields needed for reporting and investigation, with retention set per record type. | M |

### 4.6 Maintainability (MNT)

| ID | Requirement | Pri |
|---|---|---|
| NFR-MNT-01 | New backend code shall have Jest unit tests beside it (`*.spec.ts`) and new dashboard components Vitest tests; `npm test` and `npm run test:unit` pass. | M |
| NFR-MNT-02 | Schema changes shall be TypeORM migrations with working `down` methods, created with the repository's migration scripts. | M |
| NFR-MNT-03 | Standards, COR questions, reporting rules, legal packs, templates and default reminder rules shall be data loaded by seed migrations or imports, not code branches. | M |

---

## 5. Data requirements

New main entities (all scoped by team, soft-deleted, with history):

| Area | Entities |
|---|---|
| ORG | site, area, job_role, person_job_role, hours_worked, org_profile, contractor, context_issue, interested_party |
| ACT | immediate_actions gains `parent_type` and parent ids (risk first) |
| STD | standard, standard_version, clause, clause_required_info, clause_crosswalk, clause_applicability |
| GAP | gap_template, gap_question, gap_assessment, gap_item |
| AUD | extensions of the audit tables: clause links, sampling, auditor competence |
| CRT | certification, certification_audit, cb_finding |
| DOC | extensions: review frequency, periodic review record, retention, external source fields |
| CAPA | extensions: source, effectiveness criteria and checks, cause category, regulator order |
| LEG | legal_instrument, legal_requirement, compliance_evaluation, legislative_change, posting_item |
| MR | management_review, mr_input, mr_output, mr_attendee |
| TRN | course, training_requirement, training_record, training_session, attendance |
| RSK | risk_factor(+scale), risk_range, risk_setting(+factor scale, +team), activity(+team), risk_type, risk_assessment, risk, rpn, hazard, hazard_type, hazard_risk_assessment_link (WI-2001); later control, jha, jha_step, moc, opportunity |
| INS | inspection_template(+version, item), inspection, inspection_result, equipment |
| INC | incident, incident_person, witness_statement, reporting_obligation, reporting_rule, first_aid_log, work_refusal |
| EVD | evidence_link (record type, record id, clause id, note, version pinning) |
| COR | cor_programme, cor_audit, cor_score, cor_interview, cor_observation, cor_cap |
| WRK | jhsc, jhsc_member, jhsc_meeting, jhsc_recommendation, consultation_record |
| OPS | ppe_requirement, ppe_issue, emergency_plan, drill, rule, discipline_record, objective |

Retention defaults **(proposed)**: incident regulatory notices 3 years minimum (O. Reg. 420/21); training records for employment plus 3 years; COR audit evidence for two certification cycles; other records per the customer's retention schedule (FR-DOC-12).

---

## 6. Regulatory reference (Ontario)

Facts verified by the research against e-Laws consolidations and IHSA documents unless marked [verify]. Full notes and links: `docs/research/ohs-research.md`.

### 6.1 COR 2020 (IHSA)

- 14 elements, 554 points: 1 Policy and document and record control (37), 2 Hazard assessment, analysis and control (52), 3 Controls (39), 4 Procurement and contractor management (26), 5 Company rules (18), 6 PPE (32), 7 Preventative maintenance (29), 8 Training and communication (66), 9 Workplace inspections (37), 10 Investigations and reporting (39), 11 Emergency preparedness (55), 12 Statistics and records (25), 13 Legislation and other requirements (23), 14 Management review and management of change (76).
- Pass: at least 80% overall, at least 65% per element, 100% on legislated questions. Evidence from the last 12 months, three consecutive samples. Interviews one to one, sample by headcount table. All audits are submitted through AuditSoft; another submission method needs IHSA approval.
- Cycle: initial internal audit (management system in place for at least a year), IHSA desk review within 60 days, external audit by an IHSA auditor, certificate valid 3 years with a letter of good standing from maintenance audits in years 2 and 3 submitted at least 60 days before the anniversary; pending at 30 days, lost at 90 days without a letter; recertification in year 4.
- The CPO accredits ISO 45001:2018, CSA Z45001-19 and IHSA COR 2020 for SOSE; since 27 November 2025 accredited systems are treated as equivalent for any purpose they are required for (OHSA s.7.6.1(4)). IHSA grants COR equivalency to an accredited ISO 45001:2018 certificate covering Ontario operations.
- Buyers requiring COR or equivalent include the City of Toronto (all construction contracts since 31 March 2025), Infrastructure Ontario, Metrolinx and others.

### 6.2 Legal register starter pack

OHSA (R.S.O. 1990, c. O.1) including s.8 and s.9 (representative and JHSC), s.25 and s.27 (employer and supervisor duties, policy reviewed annually and posted), s.25.2 (naloxone), s.32.0.1 to s.32.0.8 (violence and harassment, including virtual harassment), s.42 (WHMIS annual review), s.43 (work refusal), s.51 to s.53.1 (notices); O. Reg. 420/21 (notices and reports); O. Reg. 297/13 (awareness training, working at heights); Reg. 851 (industrial establishments) or O. Reg. 213/91 (construction projects) by sector; Reg. 833 (biological or chemical agents), Reg. 860 (WHMIS), O. Reg. 381/15 (noise), O. Reg. 632/05 (confined spaces), O. Reg. 490/09 (designated substances), O. Reg. 480/24 (washroom cleaning records) [verify in-force date]; WSIA and Reg. 1101 (first aid); ESA touchpoints (disconnecting from work and electronic monitoring policies at 25 or more employees).

### 6.3 Incident reporting

| Trigger | To | When |
|---|---|---|
| Death or critical injury (s.51) | Inspector, JHSC or representative, union | Immediately |
| Same, written report | Director, JHSC or representative, union | Within 48 hours |
| Disabled from usual work or medical attention, including from workplace violence (s.52(1)) | JHSC or representative, union (Director only if required) | Within 4 days |
| Occupational illness (s.52(2)) | Director, JHSC or representative, union | Within 4 days |
| Prescribed incidents without injury (s.53, O. Reg. 420/21 s.4), for example a fall of 3 m or more, an arrested fall, contact with energized equipment, crane or structural failure | Director, JHSC or representative, union | Within 2 days |
| Engineer's opinion for structural, crane or excavation failures (s.53.1) | Director | Within 14 days |
| WSIB Form 7 (health care, lost time, reduced pay, modified work over 7 days) | WSIB | Received within 3 business days; penalties after 3 business days and 30 days |

Critical injury (O. Reg. 420/21 s.1): places life in jeopardy, unconsciousness, substantial loss of blood, fracture of a leg or arm, amputation of a leg, arm, hand or foot, burns to a major portion of the body, or loss of sight in an eye. Copies kept at least 3 years.

### 6.4 Inspections

JHSC worker member or representative inspects monthly, or the whole workplace at least once a year with part each month on a set schedule (OHSA s.8(6)–(7), s.9(23)–(28)). Equipment examples: fall protection before each use, construction fire extinguishers monthly, first aid boxes quarterly, project AEDs quarterly, industrial lifting devices at least annually.

### 6.5 Training

| Item | Rule |
|---|---|
| Worker awareness (O. Reg. 297/13) | As soon as practicable; proof on request, including up to 6 months after leaving |
| Supervisor awareness | Within one week of starting as a supervisor |
| Working at heights | CPO-approved provider; valid 3 years; refresher |
| JHSC certification | At least one certified member per side; parts one and two; refresher every 3 years |
| WHMIS | Before exposure; reviewed at least annually with the JHSC or representative |
| First aid (Reg. 1101) | One certified first aider per shift: basic for 5 or fewer workers, intermediate for 6 or more; valid 3 years |
| Violence and harassment | On hire and when the programme changes |

---

## 7. External interfaces

| Interface | Direction | Version 1 |
|---|---|---|
| AuditSoft (IHSA) | Out | Export package for manual entry (FR-COR-13); direct submission needs IHSA approval |
| WSIB Form 7 | Out | Printable data set (FR-INC-07); B2B XML eService is a later decision |
| MLITSD notice | Out | Printable report contents for the government web form |
| e-Laws, Ontario Regulatory Registry | In | Links per instrument; change monitoring is a could (FR-LEG-08) |
| Email (Resend) | Out | Existing, for reminders and notifications |
| iCalendar | Out | Compliance calendar feed (FR-RMD-06) |
| CSV | In | People, job roles, sites, hours worked, training records, legal rows |

---

## 8. Transition from 4es and existing data

- **Risk assessment (WI-2001):** the 4es risk and hazard module is ported as code, adapted to fourss conventions (no client tenancy, teams instead of organization units and processes). 4es data is not migrated in WI-2001; a data import is a separate decision (section 9).
- **Existing fourss data:** standard implementations, document due dates, audit checklist references and non-conformity requirements are migrated into the new clause and review models without losing links (FR-STD-03, FR-DOC-01, FR-AUD-01).

---

## 9. Open questions and proposed values

| # | Question | Proposed |
|---|---|---|
| Q1 | Can IHSA's COR 2020 audit tool questions be loaded into the product, or must each customer enter them? | Ask IHSA (cor@ihsa.ca); until then the customer imports their own copy |
| Q2 | Seek IHSA approval for direct electronic submission instead of AuditSoft entry? | Not in version 1 |
| Q3 | WSIB Form 7 B2B eService integration? | Not in version 1 |
| Q4 | Licensed legal content (CCOHS enviroOSH Ontario edition, Enhesa)? | Starter pack plus customer maintenance in version 1; evaluate CCOHS for version 2 |
| Q5 | Default 5 × 5 matrix bands | Low 1–4, medium 5–9, high 10–16, critical 17–25 (17 to 19 cannot occur on a 5 × 5, so the bands leave no gap); action threshold 10 (WI-2001 decision D14) |
| Q6 | Default effectiveness check delays | 30 days (low), 60 (medium), 90 (high and critical) |
| Q7 | Default certification body deadlines | Major: plan in 30 days, evidence in 90; minor: plan in 30 days, verified at next audit |
| Q8 | Incident rate hours base | 200,000 hours, configurable |
| Q9 | Data residency in Canada required? | Yes for Ontario public-sector buyers |
| Q10 | Import 4es risk data for existing customers? | Only if a customer moves from 4es; separate item |
| Q11 | Default reminder rules | Actions: 3 days before and daily overdue; documents: 30 days before review; audits: 14 and 1 day before; training: 60, 30, 7 days before expiry; COR: 90, 60 (submission), 30 days before anniversary; regulatory deadlines: at classification and every 12 hours |
| Q12 | Sector pack: construction (O. Reg. 213/91) or industrial (Reg. 851) or both? | Ask the customer |

---

## 10. Competitive analysis (summary)

| Capability | Enterprise suites (Intelex, Cority, VelocityEHS) | SafetyCulture | SALUS | Workhub, SiteDocs | Conformio | Fourss (this spec) |
|---|---|---|---|---|---|---|
| ISO 45001 clause evidence map and readiness | Configurable at consulting cost | No | No | No | ISO 27001 only | Built in (EVD, GAP) |
| COR element readiness | No | Templates | Yes (not IHSA-specific) | Partial | No | IHSA COR 2020 built in (COR) |
| Document control with periodic review | Yes | Weak | Partial | Partial | Yes | Yes (existing + DOC) |
| Legal register with change workflow | Yes (licensed content) | No | No | No | No | Yes, Ontario starter pack (LEG) |
| Management review | Partial | No | AI-drafted | No | Yes | Generated inputs, AI draft (MR, AI) |
| Inspections on mobile | Yes | Best | Yes | Yes | No | Responsive web (INS) |
| Ontario incident rules and Form 7 data | Unclear | No | Partial | Unclear | No | Rules engine (INC) |
| Price signal | High | US$24–29 per seat per month | Quote | About CA$4 per user per month | US$1,399–2,699 per year | — |

Ideas adopted from competitors: element readiness and gap alerts (SALUS), AI evidence assembly and auditor portal (SALUS, SiteDocs), obligation extraction with citations (Intelex, Benchmark), compliance calendar (Benchmark), read-and-acknowledge with quiz and periodic review report (Qualio), legal change implementation workflow (Quentic), hazard and control suggestions in job hazard analyses (VelocityEHS). Complaints to avoid: complexity and long setup, per-seat cost, missing revision history, rigid reports.

---

## Appendix A. Delivery roadmap (epics)

| Epic | Name | Areas | First items |
|---|---|---|---|
| E01 | Risk and hazards | RSK, ACT-02 | WI-2001 port of the 4es risk assessment module |
| E02 | Foundations | ORG, ACT, STD, EVD | sites and job roles, action engine, clause model, evidence links |
| E03 | Gap analysis and readiness | GAP, CRT | gap assessments, certification cycle |
| E04 | Documents and audits | DOC, AUD | periodic review, clause-linked checklists, programme coverage |
| E05 | CAPA | CAPA | effectiveness checks, sources, KPIs |
| E06 | Legal | LEG | legal register, Ontario pack, change workflow, postings |
| E07 | People | TRN, WRK | training matrix, JHSC |
| E08 | Field | INS, INC, OPS | inspections, incidents and Ontario reporting, emergency, PPE, contractors |
| E09 | Management review and KPIs | MR, KPI, OPS-07 | management review, objectives, dashboards |
| E10 | COR 2020 | COR | COR programme, audits, readiness board, export |
| E11 | Reminders | RMD | anchors, defaults, escalation, calendar |
| E12 | AI | AI | clause suggestions, readiness scan, management review draft |

## Appendix B. Glossary

| Term | Meaning |
|---|---|
| COR | Certificate of Recognition, granted in Ontario by IHSA against the COR 2020 standard |
| IHSA | Infrastructure Health and Safety Association, the COR authority in Ontario |
| AuditSoft | The electronic audit tool through which COR audits are submitted to IHSA |
| LOGS | Letter of Good Standing, issued after a passed maintenance audit |
| LQ | Legislated question in the COR audit tool; must score 100% |
| JHSC | Joint health and safety committee (OHSA s.9) |
| MLITSD | Ontario Ministry of Labour, Immigration, Training and Skills Development |
| CPO | Chief Prevention Officer; accredits OHSMS standards and training programmes |
| SOSE | Supporting Ontario's Safe Employers programme |
| WSIB | Workplace Safety and Insurance Board; Form 7 is the employer's report of injury |
| CB | Certification body for ISO 45001 |
| HIRA | Hazard identification and risk assessment |
| JHA | Job hazard analysis; FLHA is a field-level hazard assessment |
| MOC | Management of change |
| CAPA | Corrective and preventive action |
| Matrix | Fourss risk setting: factors with scales, risk levels with score bands, a threshold and a review period |
| Evidence binder | The per-clause and per-COR-question view of linked documents and records |
