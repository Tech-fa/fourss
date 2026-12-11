# Fourss OH&S: research notes

Research done on 2026-12-11 for `docs/ohs-spec.md`. Three parts, each with its sources:

1. ISO 45001 requirements, certification practice and what software must hold.
2. Ontario: IHSA COR 2020, the OHSA and its regulations, incident reporting, inspections and training (primary sources: IHSA documents and e-Laws consolidations).
3. Competitors: enterprise EHS suites, mid-market and Canadian COR-focused tools, with a feature matrix and ideas.

Statements marked [verify], [UNVERIFIED] or [K] were not confirmed against a primary source and must be checked before a requirement relies on them. Vendor claims about AI accuracy or time saved are the vendors' own.

---

# Research brief: OH&S management software requirements for ISO 45001:2018 (+Amd 1:2024), Ontario, Canada

**How to read this brief**
- Clause titles are the official ones. Requirement text is paraphrased, not quoted.
- Wherever a statement is convention (certification body practice or industry habit) rather than a requirement of the standard, it is labelled as such.
- Several primary documents could not be fetched or were paywalled: ISO/IEC 17021-1, IAF MD 22, and the full ISO 45001 text. Points drawn from my own knowledge of those standards are marked **[verify]**.
- Research date: 11 Dec 2026.

---

## 0. Headline facts that change the spec

- **ISO 45001:2018 is still the certifiable edition.** Amd 1:2024 (climate action) was published 23 Feb 2024. It adds two things:
  - 4.1: the organization must decide whether climate change is a relevant issue.
  - 4.2: a note that relevant interested parties can have climate-related requirements.
  - There is no transition period. Certification bodies audit it at the next audit, and LRQA says a finding is raised if there is no evidence climate change was considered.
  - Sources: [ISO 88428](https://www.iso.org/standard/88428.html), [ISO-IAF Joint Communiqué Feb 2024](https://iss.isolutions.iso.org/files/live/sites/isoorg/files/standards/popular_standards/management_systems/ISO-IAF%20Joint%20Communique%20Feb%202024.pdf), [BSI](https://www.bsigroup.com/en-IE/insights-and-media/insights/blogs/iafiso-joint-communique-on-the-addition-of-climate-change/), [LRQA](https://www.lrqa.com/en-au/latest-news/iso-heightens-focus-on-climate-change-adapting-to-new-norms), [TÜV SÜD](https://www.tuvsud.com/en-in/services/auditing-and-system-certification/climate-action-changes-amendment-1-in-management-system-standards), [AFNOR](https://www.afnor.org/en/decryptions/climate-and-decarbonization/climate-game-changer-standards-management/)
- **ISO 45001 revision is under way.**
  - The draft standard (ISO/DIS 45001) went to ballot from 16 Jun 2026 to 8 Sep 2026.
  - Publication is expected in 2027 (ISO says H1 2027; Advisera says before Sep 2027).
  - A 3-year transition is likely but not yet confirmed.
  - Changes in the draft:
    - New concept: "work-related well-being".
    - Documented information is now worded as "made available" instead of "maintained/retained".
    - New 6.3 Planning of changes.
    - 10.1 and 10.3 merged.
    - New 8.1.3 Occupational health and new 8.1.4 Return to work.
    - Management of change renumbered to 8.1.5; procurement becomes 8.1.6 "Externally provided processes, products and services".
  - Sources: [Advisera DIS comparison](https://advisera.com/articles/iso-45001-2018-vs-iso-dis-45001-2026-main-differences/), [ISO rev page](https://www.iso.org/standard/45001/rev?browse=tc), [LRQA](https://www.lrqa.com/en/latest-news/iso-45001-revision-update-dis-ballot-opening-soon/), [DNV](https://www.dnv.com/news/2026/draft-version-of-iso-45001-released/), [DQS](https://www.dqsglobal.com/en/explore/focus-area/iso-45001-revision-at-a-glance)
  - **Spec implication:** do not hard-code clause numbers.
    - Model a `Standard` → `StandardVersion` → `Clause` hierarchy.
    - Include a clause-to-clause crosswalk table (2018 → 2027).
    - Every evidence, audit, finding and gap record links to clause IDs that belong to a specific version.
- **Sister standards have already moved to the revised Harmonized Structure (HS).**
  - ISO 9001:2026 was published 16 Sep 2026. Its transition ends about 30 Sep 2029.
  - DQS reports ISO 14001:2026 has also been published [verify].
  - Sources: [NSF](https://www.nsf.org/knowledge-library/iso-90012026-published-on-september-16-2026-what-quality-leaders-need-to-know), [LRQA](https://www.lrqa.com/en-us/latest-news/iso-90012026-is-live-the-transition-period-has-begun/), [LRQA 14001](https://www.lrqa.com/en-gb/latest-news/iso-registers-draft-update-for-14001)
- **Ontario context.**
  - The province's Supporting Ontario's Safe Employers (SOSE) program, run by the Chief Prevention Officer (CPO), accepts an OHSMS based on ISO 45001:2018 or CSA Z45001-19 (the Canadian adoption with deviations). It can lead to recognition and WSIB rebates.
  - IHSA grants COR equivalency for an IAF-accredited ISO 45001 certificate that covers the full scope.
  - The software should be able to produce evidence for SOSE as well as for the certification body.
  - Sources: [Ontario SOSE](https://www.ontario.ca/page/supporting-ontarios-safe-employers-program), [CPO standard](https://ontario.ca/page/chief-prevention-officers-occupational-health-and-safety-management-system-accreditation-standard), [CSA Z45001](https://www.csagroup.org/store/product/CSA%20Z45001%3A19), [IHSA COR vs ISO](https://www.ihsa.ca/IHSA-Health-Safety-Magazine/IHSAV241/COR-and-ISO.aspx)

---

## 1. Clause structure, mandatory documented information, gap analysis, ISO 45003, OHSAS transition

### 1.1 ISO 45001:2018 clause tree (titles only; clauses 1–3 are scope, normative references, terms)

- **4 Context of the organization**
  - 4.1 Understanding the organization and its context (+Amd 1: is climate change relevant?)
  - 4.2 Understanding the needs and expectations of workers and other interested parties (+Amd 1 note on climate)
  - 4.3 Determining the scope of the OH&S management system
  - 4.4 OH&S management system
- **5 Leadership and worker participation**
  - 5.1 Leadership and commitment
  - 5.2 OH&S policy
  - 5.3 Organizational roles, responsibilities and authorities
  - 5.4 Consultation and participation of workers
- **6 Planning**
  - 6.1 Actions to address risks and opportunities
    - 6.1.1 General
    - 6.1.2 Hazard identification and assessment of risks and opportunities
      - 6.1.2.1 Hazard identification
      - 6.1.2.2 Assessment of OH&S risks and other risks to the OH&S MS
      - 6.1.2.3 Assessment of OH&S opportunities and other opportunities
    - 6.1.3 Determination of legal requirements and other requirements
    - 6.1.4 Planning action
  - 6.2 OH&S objectives and planning to achieve them
    - 6.2.1 OH&S objectives
    - 6.2.2 Planning to achieve OH&S objectives
- **7 Support**
  - 7.1 Resources
  - 7.2 Competence
  - 7.3 Awareness
  - 7.4 Communication: 7.4.1 General, 7.4.2 Internal, 7.4.3 External
  - 7.5 Documented information: 7.5.1 General, 7.5.2 Creating and updating, 7.5.3 Control of documented information
- **8 Operation**
  - 8.1 Operational planning and control
    - 8.1.1 General
    - 8.1.2 Eliminating hazards and reducing OH&S risks
    - 8.1.3 Management of change
    - 8.1.4 Procurement: 8.1.4.1 General, 8.1.4.2 Contractors, 8.1.4.3 Outsourcing
  - 8.2 Emergency preparedness and response
- **9 Performance evaluation**
  - 9.1 Monitoring, measurement, analysis and performance evaluation: 9.1.1 General, 9.1.2 Evaluation of compliance
  - 9.2 Internal audit: 9.2.1 General, 9.2.2 Internal audit programme
  - 9.3 Management review
- **10 Improvement**
  - 10.1 General
  - 10.2 Incident, nonconformity and corrective action
  - 10.3 Continual improvement
- **Annex A** is informative guidance only. Auditors cite clauses 4–10, not Annex A.
- Sources: [EcoOnline clause overview](https://www.ecoonline.com/en-ca/blog/iso-45001-clauses/), [Advisera structure](https://advisera.com/45001academy/?p=5139), [BSI self-assessment](https://www.bsigroup.com/globalassets/localfiles/en-au/45001/iso45001_self-assessment_guide_bsi0259_2202.pdf)

### 1.2 Mandatory documented information

The standard uses two wordings:
- "Maintain" means a document that is kept current.
- "Retain" means a record that is kept as evidence.

Software should tag each item with a `docType = document | record`.

| Clause | Item | Type |
|---|---|---|
| 4.3 | Scope of the OH&S MS | Document |
| 5.2 | OH&S policy | Document |
| 5.3 | Roles, responsibilities, authorities | Document |
| 6.1.1 | Risks and opportunities, plus the processes and actions to address them (to the extent needed for confidence they're carried out as planned) | Document and record |
| 6.1.2.2 | Methodology and criteria for assessing OH&S risks | Document |
| 6.1.3 | Legal and other requirements (kept up to date) | Document and record |
| 6.2.2 | OH&S objectives and plans to achieve them | Document and record |
| 7.2 | Evidence of competence | Record |
| 7.4.1 | Evidence of communications (as appropriate) | Record |
| 7.5.3 | External-origin documented information, identified and controlled | Record/list |
| 8.1.1 | Operational control info (to the extent needed for confidence) | Document and record |
| 8.2 | Emergency preparedness process and plans for responding to potential emergencies | Document and record |
| 9.1.1 | Monitoring/measurement results; calibration/verification of equipment | Record |
| 9.1.2 | Compliance evaluation results | Record |
| 9.2.2 | Audit programme implementation and audit results | Record |
| 9.3 | Management review results | Record |
| 10.2 | Nature of incidents/NCs, actions taken, results of actions including effectiveness | Record |
| 10.3 | Evidence of continual improvement results | Document and record |

- Commonly documented but **not mandatory**:
  - Context/interested-parties procedure
  - OH&S manual
  - Consultation and participation procedure
  - HIRA procedure
  - Communication procedure
  - Document control procedure
  - Operational control and MOC procedures
  - Internal audit, management review, incident investigation and NC/CA procedures
- Source: [Advisera mandatory documentation checklist PDF](https://info.advisera.com/hubfs/45001Academy/45001_Free_downloads/Checklist_of_Mandatory_Documentation_Required_by_ISO_45001_EN.pdf)

### 1.3 Compliance monitoring and gap analysis

**Structure**
- One assessment item per clause or sub-clause. Often one or more questions per "shall"; there are roughly 100–130 items for 45001.
- Each item carries:
  - question
  - guidance / "what good looks like"
  - evidence expected
  - evidence seen (attachments, links to records)
  - interviewee
  - score
  - gap description
  - recommended action
  - owner
  - priority
  - target date

**Scoring scales**
- None is standardized; make the scale configurable per assessment template.
- Conformity status: Conforming / Partially conforming / Nonconforming / Not applicable. N/A needs a written justification, especially for scope exclusions; note that 45001 has no "exclusions" clause, so N/A must be justified by context.
- Maturity 0–4 (or 0–5), a common convention rather than an official scale: 0 not addressed, 1 ad hoc/informal, 2 defined/partially implemented, 3 implemented and conforming, 4 effective and improving. Show a radar/heat map by clause.
- Points/yes-no totals (BSI style): one point per "yes". BSI's bands are 0–22 early, 23–32 moderate, 33–45 mature.
- Pre-audit "mock audit" mode: grade findings as Major / Minor / OFI using certification body definitions (see §3).

**Outputs**
- Gap report: executive summary, % conformity by clause, heat map, list of gaps with evidence.
- Prioritized action plan: gap → action → owner → due date. Actions flow into the corrective-action/task module.
- Re-assessment comparison: before/after delta between assessment versions.
- Readiness verdict for stage 1/stage 2.

**What auditors expect** before stage 2:
- At least one full internal audit covering all clauses.
- At least one management review.
- Typically about 3 months of operating records. This is certification body practice, not a requirement in the standard.

- Sources: [BSI self-assessment (NZ)](https://www.bsigroup.com/siteassets/pdf/en/insights-and-media/insights/brochures/nz-as-scert-lg-nss-hsw-iso45001-mp-occupationalhealthandsafety-0425-self-assess.pdf), [SafetyCulture gap template](https://safetyculture.com/library/professional-services/iso45001-safety-gap-analysis-report-xmnybg6p39ijxtwf), [LRQA gap factsheet](https://www.lrqa.com/en-my/resources/iso-45001-gap-analysis-factsheet/)

### 1.4 ISO 45003:2021 (psychological health and safety)

- It is a **guideline and not certifiable**. It is built to be used inside a 45001 system and follows the same clause structure, with psychosocial content under clauses 5, 6 and 8.
- 45001 itself already requires psychosocial hazards to be identified: 6.1.2.1 lists work organization, social factors (workload, hours, harassment, bullying, victimization), leadership and culture. Auditors therefore expect psychosocial hazards in the HIRA.
- Some certification bodies (e.g., DNV) offer 45003 alignment assessment as an add-on.
- **Ontario link:** the OHSA workplace harassment program must be reviewed at least annually. Since Bill 190, the definition includes harassment through information and communication technology (ICT).
- **Spec implication:**
  - Include a "psychosocial" hazard category, for example demands, control, support, relationships, role, change, remote/isolated work, violence/harassment.
  - Support survey and anonymous-report inputs.
  - The DIS 2026 "well-being" concept will strengthen this.
- Sources: [ANSI blog](https://blog.ansi.org/ansi/iso-45003-2021-psychological-safety-at-work/), [ISO 64283](https://www.iso.org/standard/64283.html), [DNV 45003](https://www.dnv.com/ca/services-from-dnv/iso-45003-service), [BSI HSW mapping](https://www.bsigroup.com/globalassets/localfiles/en-au/_brochures/v1.3_hsw-mapping_web_au.pdf)

### 1.5 OHSAS 18001 → ISO 45001

- ISO 45001 was published March 2018. The migration deadline was 11/31 Mar 2021, extended by IAF to Sep 2021 because of COVID. OHSAS 18001 has since been withdrawn.
- Key differences from 18001:
  - High Level Structure.
  - Context and interested parties.
  - Leadership accountability, which cannot be delegated.
  - Consultation and participation of **non-managerial workers**.
  - Risks **and opportunities**.
  - Procurement, contractors and outsourcing.
  - No "management representative" requirement.
  - "Documented information" replaces documents and records.
- Sources: [IAF MD 21](https://sac-accreditation.gov.sg/files/Documents/Management%20system%20and%20products%20certification/IAF-MD21-(Migration-to-ISO45001-2018).pdf), [BSI FAQ](https://www.bsigroup.com/globalassets/localfiles/en-my/ISO%2045001/iso-45001-faqs-en-gb-1020.pdf), [DNV key changes](https://www.dnv.com/assurance/Management-Systems/new-iso/transition/key-changes-in-iso-45001-vs-ohsas-18001.html)

---

## 2. Internal audit (9.2 + ISO 19011:2018)

### What 45001 requires
- **9.2.1:** audits at planned intervals that establish whether the OH&S MS conforms to the organization's own requirements and to ISO 45001, and is effectively implemented and maintained.
- **9.2.2:**
  - Plan, establish, implement and maintain an audit programme, covering frequency, methods, responsibilities, **consultation**, planning requirements and reporting. It must take into account the importance of processes and the results of previous audits.
  - Define criteria and scope for each audit.
  - Select auditors so that the audit process is objective and impartial.
  - Report results to relevant managers. Report relevant results to **workers, worker representatives** and other relevant interested parties.
  - Act on nonconformities and continually improve.
  - **Retain** evidence of programme implementation and results.
- Under 5.4, workers must be consulted on planning the audit programme. Capture this as evidence.

### ISO 19011:2018 structure, useful for workflow design
- Clause 4: seven principles. Integrity, fair presentation, due professional care, confidentiality, independence (the basis of impartiality), evidence-based approach, risk-based approach.
- 5 Managing an audit programme:
  - 5.2 objectives
  - 5.3 programme risks and opportunities
  - 5.4 establishing the programme (roles, competence, extent, resources)
  - 5.5 implementing: 5.5.2 objectives/scope/criteria per audit; 5.5.3 methods; 5.5.4 team selection; 5.5.5 assigning a team leader; 5.5.6 results; 5.5.7 records
  - 5.6 monitoring
  - 5.7 review and improvement
- 6 Conducting an audit:
  - 6.2 initiating (contact, feasibility)
  - 6.3 preparing (document review, audit plan, work assignment, work documents/checklists)
  - 6.4 conducting (opening meeting, communication, collecting and verifying information by sampling, generating findings, conclusions, closing meeting)
  - 6.5 report
  - 6.6 completion
  - 6.7 follow-up
- 7: auditor competence and evaluation.
- Annex A: guidance on sampling, auditing context, leadership, compliance, virtual audits, supply chain.
- Sources: [ISO 19011 preview (TOC)](https://cdn.standards.iteh.ai/samples/70017/559078f9a2634aca84ff0a6aac1498f6/ISO-19011-2018.pdf), [BSI 19011 overview](https://knowledge.bsigroup.com/products/guidelines-for-auditing-management-systems), [Johner](https://blog.johner-institute.com/regulatory-affairs/iso-19011/)

### Best practice and auditor expectations
- **Programme**
  - Usually a multi-year matrix of clauses/processes × sites/departments × year or quarter.
  - Every clause and process is covered within the cycle. Three years, aligned to the certificate cycle, is convention; the standard does not specify a period.
  - Coverage is risk-weighted: high-risk operations, recent incidents, legal changes and prior findings are audited at least annually.
  - Certification body auditors check that the programme exists, that it is risk-based, that it has actually been executed, and that coverage is complete before stage 2 and before recertification.
- **Impartiality:** auditors must not audit their own work or area. Software should block or warn when an auditor is assigned to their own department or process owner role, and should keep an auditor competence register (training, lead-auditor certificate, audits performed, evaluations).
- **Audit plan fields:**
  - audit ID
  - type (system / process / compliance / contractor / follow-up)
  - objectives
  - scope (sites, processes, shifts)
  - criteria (ISO 45001 clauses, legal register items, procedures)
  - dates and times
  - auditee contacts
  - team (lead, members, observers, guides)
  - methods (on-site / remote)
  - sampling approach
  - risks to the audit
  - worker representative involvement
- **Checklist:** questions linked to clause IDs and to the org's own procedures. Each response carries:
  - result: C / NC / OFI / Obs / N/A
  - objective evidence (documents sampled, records IDs, people interviewed by role, observations)
  - photos
  - sample size
- **Sampling:** record population, sample size, and selection method (random or judgemental) per test. 19011 Annex A.6 covers judgement-based and statistical sampling.
- **Findings classification** (configurable picklist):
  - Major NC: absence or total breakdown of a requirement, a systemic failure, or a legal non-compliance or significant risk to workers.
  - Minor NC: an isolated lapse.
  - OFI.
  - Observation / concern: a potential future NC.
  - Positive practice / strength.
  - Every NC must cite the requirement (clause or legal item), a statement of nonconformity, and objective evidence.
- **Report contents:**
  - objectives, scope, criteria, dates, team, auditees
  - summary/conclusion on conformity and effectiveness
  - findings table with grading
  - positives, sampling limitations, obstacles, unresolved diverging opinions
  - distribution list, which must include worker reps/JHSC
  - follow-up requirements
- **Lifecycle:**
  - Programme: Draft → Approved → Active → Closed (with coverage %).
  - Audit: Planned → Scheduled → In preparation → In progress → Fieldwork complete → Draft report → Report issued → Follow-up → Closed. Also Cancelled/Postponed, which needs a reason and a reschedule.
  - Finding: Open → CA in progress (links to §5) → Verified → Closed.

---

## 3. Certification audits (ISO/IEC 17021-1:2015, IAF MD 5, IAF MD 22, ISO/IEC TS 17021-10)

### Cycle
- The cycle runs: initial certification (stage 1 + stage 2) → surveillance in year 1 → surveillance in year 2 → recertification before expiry in year 3. The certificate is valid 3 years.
- 17021-1 §9.1.3: at least one audit (surveillance or recertification) **every calendar year**. Postponing a surveillance into the following year is not acceptable.
- The first surveillance must be within 12 months of the certification decision **[verify, often cited as 9.6.2.2]**.
- Most certification bodies run surveillance at least every 12 months.
- Sources: [EA FAQ](https://european-accreditation.org/wp-content/uploads/2018/10/eacc-faq.pdf), [LRQA CIN040 ISO 45001 assessment process](https://assets.lrqa.com/m/61fa627d8c82613b/original/CIN040-ISO-45001-Assessment-Process-Global.pdf), [study guide](https://open-exam-prep.com/study-guides/cqi-irca-ems-lead-auditor/audit-reporting-corrective-action/certification-process-surveillance)

### Stage 1 (document review and readiness)
- The auditor:
  - reviews documented information
  - assesses site conditions and readiness
  - confirms scope, processes, sites, legal compliance status, HIRA approach and objectives
  - checks that internal audits and management review are planned and performed
  - plans stage 2
- For OH&S, stage 1 is generally on-site **[verify, IAF MD 22]**.
- Issues are raised as "areas of concern" that could become NCs at stage 2.

### Stage 2
- Full implementation and effectiveness audit on-site, interviewing workers.
- For OH&S, process control and risk control cannot be audited remotely (IAF MD 5). LRQA allows up to 50% remote only for audits of 2 days or more.

### Surveillance content
- Each surveillance typically covers **[verify, 17021-1 §9.6.2.2]**:
  - internal audits and management review
  - actions on prior NCs
  - complaints handling
  - progress toward objectives
  - continual improvement
  - operational control
  - changes
  - use of certification marks
  - a rotating sample of other clauses and sites
- LRQA lists changes to context, internal audit/management review, and objective/programme progress.

### Recertification
- Run like a stage 2. It includes a review of system performance over the cycle (trends, audit lessons).
- If certification lapses, it can be restored within 6 months if recertification activities are completed; otherwise at least a stage 2 is needed ([EA](https://european-accreditation.org/?p=43020)).

### Nonconformity grading (17021-1 §3)
- A major NC affects the capability of the management system to achieve its intended results.
- Several minors against the same requirement can amount to a systemic failure, which makes a major ([EA](https://european-accreditation.org/?p=43034)).

### NC closure timelines
- ISO 45001 sets **no** fixed closure period ([ASSP Q&A](https://www.assp.org/news/update-on-iso-management-systems-standards)). Timelines come from 17021-1 and each certification body's own rules.
- **Initial certification, major NC:** corrections and corrective actions must be verified before certification. If the certification body cannot verify them within **6 months of the last day of stage 2**, it repeats stage 2 ([EA](https://european-accreditation.org/?p=43020)). Certification bodies typically ask for the root cause and action plan within about 14–30 days and evidence within 30–90 days. A follow-up visit or desk review may be needed.
- **Surveillance major NC:** LRQA arranges a special visit, normally within 3 months, which is the first step of its suspension process. Some certification bodies set shorter deadlines for safety-critical majors (e.g., 1 month, or 1 week for an imminent threat).
- **Minor NC:** the certification body accepts a corrective action plan (often within 30 days) and verifies implementation and effectiveness at the next audit.
- Sources: [certbetter](https://certbetter.com/blog/how-long-does-it-take-to-close-audit-nonconformities), [NSF](https://www.nsf.org/management-systems/environmental-health-safety-management-systems/occupational-health-safety), [TQCSI](https://www.tqcsi.com/uploads/PDFs/Policies/10-ISO-45001.pdf), [Schellman](https://www.schellman.com/blog/what-to-do-iso-related-nonconformity)
- **Spec:** the certification-body finding record needs these fields:
  - CB-assigned NC number
  - grade
  - clause
  - CB response deadline (configurable)
  - evidence-submission deadline
  - CB acceptance status: Submitted / Accepted / Rejected / Verified-closed

### Audit days (IAF MD 5:2019/2023)
- One audit day is normally 8 hours.
- For OH&S, the base time comes from Table OH&SMS 1, by **effective number of personnel** (contractors and subcontractors included) × complexity category (**high / medium / low**, based on the nature, number and severity of OH&S risks; Table OH&SMS 2 maps sectors).
- Adjustment factors exist, but the total reduction may not exceed **30%**.
- OH&S-specific increases apply for:
  - accident rates above the sector average
  - OH&S legal proceedings
  - shutdowns or turnarounds
- Surveillance is about **1/3** of initial audit time. Recertification is about **2/3** of the time an initial audit would take at that point.
- Reductions for repetitive or similar work must consider OH&S risk.
- Sources: [IAF MD 5 issue 4 v3 2023 (SAC)](https://www.sac-accreditation.gov.sg/files/iaf-md-5-issue4-version3-2023.pdf), [IAS MD5 training summary](https://cdn-v2.iasonline.org/wp-content/uploads/2021/02/6.-IAF-MD5.pdf), [UKAS](https://www.ukas.com/resources/technical-bulletins/iaf-md5-update/)
- **Spec:**
  - Store effective headcount, shift pattern, sites and complexity category on the organization profile so the customer can sanity-check certification body quotes.
  - Keep accreditation-body info: in Canada, certification bodies are accredited by SCC or another IAF MLA signatory ([SCC OHSMS requirements](https://scc-ccn.ca/resources/publications/accreditation-requirements-occupational-health-and-safety-management-systems)).

### Readiness checklist and evidence pack (export)
- Scope statement; policy (signed, dated, communicated); org chart and roles.
- Context/issues register including the **climate-change determination**; interested parties register.
- HIRA register and methodology; opportunities register.
- Legal register with the latest compliance evaluation.
- Objectives and KPI dashboard (12-month trend).
- Training matrix with % complete.
- Consultation records (JHSC minutes).
- Document master list; operational controls and MOC log; contractor controls.
- Emergency plans and drill records.
- Inspection records; calibration log.
- Incident/NC/CA log with effectiveness checks.
- Internal audit programme, audit reports and closures.
- Management review minutes and actions.
- Continual improvement log.
- Prior certification body report and NC closure evidence.
- Lifecycle: CB audit Planned → Pre-audit pack prepared → In progress → Report received → NC response submitted → CB accepted → Certified/Continued/Recertified (or Suspended / Withdrawn).

---

## 4. Document control (7.5)

### Requirements
- 7.5.1: documented information is what the standard requires plus what the organization decides it needs. The amount depends on size, complexity, competence, and **legal requirements**.
- 7.5.2: when creating or updating, ensure:
  - identification and description (title, date, author, reference number)
  - format and media
  - review and approval for suitability and adequacy
- 7.5.3:
  - Available and suitable where and when needed.
  - Protected against loss of confidentiality, improper use and loss of integrity.
  - Controlled for distribution, access, retrieval and use; storage and preservation including legibility; changes (version control); retention and disposition.
  - External-origin documents identified and controlled.
  - Records protected from unintended alteration.
  - Access may be view-only or view-and-change.
- DIS 2026 / revised HS: "maintain/retain" becomes "made available". Expect the same controls ([Advisera](https://advisera.com/articles/iso-45001-2018-vs-iso-dis-45001-2026-main-differences/), [DQS HS](https://www.dqsglobal.com/en/explore/white-papers/high-level-and-harmonized-structure-visualization)).

### What auditors look for
- Current approved versions at the point of use, with no uncontrolled printouts.
- Obsolete documents withdrawn or marked.
- Change reason recorded.
- External docs, such as legislation, SDSs and manufacturer manuals, are current.
- Records are legible, retrievable and protected.
- Workers were consulted where appropriate (5.4).

### Workflow
Draft → In review (reviewers, comments) → Pending approval (approver ≠ author) → Approved/Effective (effective date, publish/distribute, trigger read-and-acknowledge and/or training) → Periodic review due → Under revision (new minor or major version) → Superseded/Obsolete (archived, retained per schedule) → Disposed (with disposal record).

### Data fields
- Doc ID; title; type (policy / procedure / work instruction / form / plan / record / external)
- Clause mapping; owner; author; reviewers; approver
- Version (major.minor); status
- Effective date; next review date (default 12 or 24 months, configurable; annual is common, and Ontario OHSA policies require annual review)
- Change summary/reason; MOC link
- Distribution list / audience (roles, sites)
- Training required (Y/N); acknowledgment required (Y/N) and due days
- Confidentiality level
- Language versions (Ontario workplaces may need multiple languages)
- Retention period and trigger (e.g., from superseded date)
- Disposition method
- External-source fields: issuer, URL, edition date, last checked
- Linked records; audit trail (who/what/when, immutable)

### Retention
- ISO sets no periods; the organization defines them in a retention schedule.
- Ontario examples:
  - O. Reg. 297/13 awareness training records: no fixed period ([Ontario guide](https://www.ontario.ca/document/guide-occupational-health-and-safety-act-requirements-basic-awareness-training/records)).
  - Exposure and medical surveillance records under hazard-specific regulations, plus WSIB claim records, can require long retention **[verify per regulation]**.
- Spec: a configurable retention-rule engine with legal holds.

### Read-and-acknowledge
- Per-user assignment, due date, reminders/escalation, e-signature/attestation timestamp, optional comprehension quiz.
- Re-trigger on a major revision only.
- Completion report by role and site. This is evidence for 7.3 and 7.4.

---

## 5. Nonconformity and corrective action (10.2)

### Requirements
- **React in a timely manner:** control and correct; deal with the consequences.
- **Evaluate, with the participation of workers and other relevant interested parties,** whether corrective action is needed to remove root causes:
  - investigate the incident or review the NC
  - determine causes
  - determine whether similar incidents or NCs exist or could occur
- **Review existing risk assessments** as appropriate.
- **Determine and implement actions** using the **hierarchy of controls** (8.1.2) and **MOC** (8.1.3). Assess risks from new or changed hazards *before* acting.
- **Review effectiveness** of actions.
- **Change the OH&S MS** if needed.
- Corrective actions must be appropriate to the effects or potential effects.
- **Retain** records of the nature of incidents/NCs, actions taken, and results including effectiveness.
- **Communicate** to relevant workers, worker representatives and interested parties.

### Root cause analysis methods
- 5 Whys; fishbone/Ishikawa (6M: people, methods, machines, materials, measurement, environment, plus management/organization)
- Fault tree; barrier analysis; change analysis
- Bow-tie; TapRooT/ICAM-style causal taxonomies
- Human factors classification (HFACS)
- Spec:
  - Pluggable RCA templates.
  - Store immediate, underlying/contributing and root/systemic causes.
  - Cause categories coded for trending.

### Verification: two separate steps (auditor hot spot)
1. **Verification of implementation:** was the action done as planned? Evidence required. Done by the action owner's manager or the EHS team.
2. **Verification of effectiveness:** did it stop recurrence or reduce the risk?
   - Done after a waiting period set by severity. 30/60/90 days, or 3–12 months, is convention, not ISO.
   - Criteria are defined when the plan is made (e.g., no repeat in 6 months, audit sample of 10 jobs all compliant, exposure measurement below the OEL).
   - The verifier should be independent of the implementer.
   - If ineffective: **reopen**, re-do the RCA, add actions.
- Good test: do the *root causes* stop recurring, not just the symptom ([Texas DSHS](https://www.dshs.texas.gov/sites/default/files/hivstd/qm/files/202107EssentialEvaluation.pdf), [NSF on CAPA failure](https://www.nsf.org/knowledge-library/why-capa-keeps-failing-what-strong-organizations-differently)).

### Lifecycle
Reported → Triaged (classification, severity) → Containment/correction → Investigation & RCA → Action plan approved → Actions in progress → Implemented (implementation verified) → Effectiveness check pending (dated) → Effective → Closed. If ineffective: Reopened → RCA. Also Rejected/Duplicate (with reason).

### Data fields
- ID; source (internal audit / CB audit / inspection / incident / worker report / legal evaluation / MR / complaint / regulator order)
- Clause and legal-item references; site/area/process; date found; reporter (anonymous option)
- Description and objective evidence; severity/risk rating; containment actions with date
- RCA method and causes; similar-occurrence check (Y/N + scope)
- Linked HIRA entries updated (Y/N + link); hierarchy-of-controls level per action; MOC link
- Actions: description, owner, due date, status, implementation evidence
- Effectiveness criteria, check date, verifier, result
- Worker participation (names/roles, JHSC rep); communication record
- Ministry order number and compliance date, if a regulator order (Ontario MLITSD)
- Cost; closure approval

### CAPA KPIs
- % actions overdue; ageing buckets (<30 / 30–60 / >60 days)
- Average days to close by severity; % closed on time
- **% effective at first verification**; reopen rate; **recurrence rate** of same root cause
- % actions at higher-order controls (elimination/substitution/engineering vs admin/PPE)
- NC count by clause/source/site trend
- NSF warns that on-time closure on its own drives the wrong behaviour.
- Source: [Scribd KPI doc](https://www.scribd.com/document/702215337/KPI-in-Monitoring-Success)

---

## 6. Legal and other requirements (6.1.3) and evaluation of compliance (9.1.2)

### Requirements
- **6.1.3:** establish a process to:
  - determine and have access to up-to-date legal and other requirements that apply to hazards, risks and the OH&S MS
  - determine how they apply and what needs to be communicated
  - take them into account in the OH&S MS
  - **maintain and retain** documented information and keep it updated
  - "Other requirements" include collective agreements, customer/contract requirements, corporate standards, voluntary codes (e.g., CSA standards called up by contract), and the SOSE/CPO standard.
- **9.1.2:**
  - determine frequency and methods of compliance evaluation
  - evaluate compliance and act if needed
  - maintain knowledge and understanding of compliance status
  - **retain** results
- Management review must consider changes in legal requirements and the results of compliance evaluation.
- Auditors expect:
  - a register specific to the site's activities, not a generic list of acts
  - evidence that compliance was actually *evaluated*: inspection data, permits, training records, monitoring results
  - action on non-compliance
  - awareness of recent changes

### Register structure (one row per requirement; parent: instrument)
- Jurisdiction (federal / Ontario / municipal)
- Instrument (Act / Regulation / Code / Standard / permit / order)
- Citation: section/subsection
- Plain-language requirement summary; topic/hazard category; applicability (Y/N/partial) with rationale
- Applicable sites/areas/roles; linked hazards (HIRA IDs); linked controls/documents/training
- Owner; how complied (control description)
- Evidence required and evidence links
- Evaluation method (inspection / record review / monitoring / interview)
- Evaluation frequency and next due; last evaluation date; evaluator
- Compliance status (Compliant / Partially / Non-compliant / Not evaluated / N/A)
- Linked actions; version/effective date of the instrument; change log

### Ontario example entries (verify on e-Laws)
- **OHSA R.S.O. 1990 c. O.1:**
  - s.25(2)(j): written OHS policy and program, reviewed at least annually and posted, where 6 or more workers.
  - s.32.0.1–32.0.8: violence and harassment policies, reviewed at least annually; harassment program; risk assessment for violence; investigations. ICT/virtual harassment included since Bill 190, in force 28 Oct 2024.
  - s.9: JHSC (20+ workers) or health and safety representative (6–19). Monthly inspection of part of the workplace, with the whole workplace inspected at least annually (s.9(26)–(27)). Virtual JHSC meetings now permitted.
  - s.51–53: critical injury/fatality notice, now including O. Reg. 420/21 report content and copies to JHSC/HSR/union. s.52 notice for lost time, medical aid and occupational illness.
- **O. Reg. 297/13:** worker and supervisor awareness training records; working-at-heights training validity.
- **Sector and other regulations:** Reg. 851 (Industrial Establishments, including pre-start health and safety reviews), Reg. 860 (WHMIS, annual review of worker education), Reg. 1101 (first aid, under the WSIB Act), O. Reg. 490/09 (designated substances), O. Reg. 381/15 (noise), O. Reg. 213/91 (construction, if applicable).
- **Watch-list:** Bill 190 washroom cleaning records, which were "to be proclaimed" as of 2024–25 sources.
- Sources: [Ontario harassment law](https://www.ontario.ca/page/understand-law-workplace-violence-and-harassment), [OHSA guide Part III.0.1](https://www.ontario.ca/document/guide-occupational-health-and-safety-act/part-iii0i-workplace-violence-and-workplace-harassment), [OHSA guide Part II (JHSC)](https://www.ontario.ca/document/guide-occupational-health-and-safety-act/part-ii-administration), [O. Reg. 297/13](https://www.ontario.ca/laws/regulation/130297), [Bill 190: McCarthy](https://www.mccarthy.ca/en/insights/blogs/canadian-employer-advisor/five-bills-in-what-employers-need-to-know-about-ontario-s-latest-working-for-workers-act), [WSPS Bill 190](https://www.wsps.ca/resource-hub/home/working-for-workers-five-act), [Toronto JHSC inspections](https://www.toronto.ca/city-government/accountability-operations-customer-service/city-administration/corporate-policies/people-equity-policies/jhsc-workplace-inspections/)

### Legislative change tracking process
- Sources to monitor:
  - e-Laws keeps consolidated versions (v1…vN); each regulation has version history.
  - Ontario Gazette; MLITSD news.
  - Associations: WSPS, IHSA, PSHSA, WSN.
  - Law-firm bulletins; subscription legal-register services.
- Workflow: Change detected → Logged (source, effective date) → Applicability assessed (owner) → Impact actions (update register row, documents, training, HIRA via MOC) → Communicated (JHSC, workers) → Closed → Input to management review.
- Statuses: New / Under review / Applicable–actions open / Implemented / Not applicable.

---

## 7. Management review (9.3)

### Required inputs (paraphrased)
- Status of actions from previous reviews.
- Changes in external and internal issues (now including climate), interested-party needs, legal and other requirements, and risks and opportunities.
- How far the OH&S policy and objectives have been met.
- OH&S performance, including trends in:
  - incidents, NCs, corrective actions and continual improvement
  - monitoring and measurement results
  - compliance evaluation results
  - audit results
  - consultation and participation of workers
  - risks and opportunities
- Adequacy of resources.
- Relevant communications with interested parties.
- Opportunities for continual improvement.

### Required outputs/decisions
- Continuing suitability, adequacy and effectiveness of the OH&S MS.
- Continual improvement opportunities.
- Any need for changes to the OH&S MS.
- Resources needed.
- Actions, if needed.
- Opportunities to improve integration with business processes.
- Implications for strategic direction.

### Also required
- Top management communicates relevant outputs to workers and worker representatives.
- **Retain** evidence of the results.

### Auditors look for
- Every mandatory input visibly addressed. A missing input is a classic minor NC.
- Top management actually attended; delegation is a red flag under 5.1.
- Decisions recorded with owners and dates.
- Outputs communicated to workers (e.g., JHSC minutes, postings).
- At least annual frequency in practice.

### Spec
- MR meeting record: date, attendees (role, top-mgmt flag), period covered.
- Agenda auto-generated from the input checklist, each item pre-populated with system data such as KPI trends, audit summary, open CAPAs, legal changes and objective status.
- Discussion notes and conclusion per input; decisions; action items linked to the action module.
- Minutes approval/sign-off; distribution/communication record.
- Lifecycle: Scheduled → Inputs prepared → Held → Minutes draft → Approved → Actions tracked → Closed.

---

## 8. Competence (7.2) and awareness (7.3)

### Requirements
- **7.2:**
  - Determine the competence needed by workers that affects OH&S performance.
  - Ensure competence through education, training or experience.
  - Include the ability to identify hazards.
  - Take action to acquire competence and evaluate the effectiveness of that action.
  - **Retain** evidence.
- **7.3:** workers must be made aware of:
  - the policy and objectives
  - their contribution and the benefits of improved performance
  - the implications of not conforming
  - incidents and investigation outcomes relevant to them
  - hazards, risks and actions relevant to them
  - their ability to remove themselves from imminent and serious danger without undue consequences (in Ontario, cf. the OHSA right to refuse, s.43)
- **5.4(d):** non-managerial workers participate in determining competence requirements, training needs and training evaluation.

### Auditors look for
- A role-based training needs analysis.
- Matrix completeness; expired certificates; contractors' competence.
- Training effectiveness evidence, not just attendance.
- Interviews showing workers know their hazards and their right to refuse.

### Data model
- **Role/Job profile** → required competencies (course, certificate, licence, on-the-job sign-off), with:
  - mandatory/legal flag and legal register link
  - initial vs refresher
  - validity period (e.g., working at heights 3 years; first aid per certificate; WHMIS annual review)
  - grace period
  - assessment required
- **Training matrix:** people × required items, with cell status: Not required / Required–not started / Scheduled / In progress / Completed–valid / Expiring (≤ N days) / Expired / Exempt (with reason, cf. O. Reg. 297/13 exemptions).
- **Training record:** person, course, version, date, provider/instructor, delivery mode, score/pass, certificate number and attachment, expiry, evaluator, effectiveness evaluation (Kirkpatrick levels 1–4: reaction, learning test, observed behaviour, results), employee acknowledgement.
- **Automation:**
  - Assign training on role change, new hire or document revision.
  - Expiry reminders at 60/30/7 days.
  - Escalate to the supervisor.
  - Block work assignment or permit issuance if competence is missing (optional).
  - Produce written proof of completion on request (O. Reg. 297/13 s.4).
  - Contractor competence uploads.
- **Awareness:** campaigns, toolbox talks and safety alerts, with attendance and acknowledgements, linked to incidents/hazards.
- Sources: [Ontario awareness training guide](https://www.ontario.ca/document/guide-occupational-health-and-safety-act-requirements-basic-awareness-training/records), [Ontario four steps](https://www.ontario.ca/page/worker-health-and-safety-awareness-four-steps)

---

## 9. Hazard identification and risk assessment (6.1.2), hierarchy of controls (8.1.2), MOC (8.1.3)

### Hazard identification sources (6.1.2.1, paraphrased)
- Work organization and social factors: workload, hours, victimization, harassment, bullying, leadership, culture.
- Routine and non-routine activities and situations: infrastructure, equipment, materials, substances, physical conditions.
- Product/service lifecycle: design, R&D, production, construction, maintenance, disposal.
- Human factors; how work is actually performed.
- Past incidents, internal and external, including emergencies.
- Potential emergencies.
- People: workers, contractors, visitors, others nearby, and workers at locations not under the organization's control.
- Design of workplaces, processes, equipment and procedures.
- Situations near the workplace, both controlled and not controlled.
- Actual or proposed changes; changes in knowledge of hazards.

### Assessment (6.1.2.2–6.1.2.3)
- Assess OH&S risks from identified hazards, considering the effectiveness of existing controls, and other risks to the OH&S MS.
- The methodology and criteria must be **documented** and must be proactive rather than reactive.
- Opportunities (6.1.2.3):
  - Improve OH&S performance, for example by adapting work, organization and environment to workers, or by eliminating hazards.
  - Improve the management system.

### Methodology options
- Likelihood × severity matrices:
  - 3×3 for simple operations.
  - 4×4.
  - 5×5, the most common: scores 1–25, with bands such as Low 1–4, Medium 5–9, High 10–16, Critical 20–25. Bands are configurable.
- Capture **inherent** risk (no controls), current (existing controls), and **residual** risk after proposed controls.
- An ALARP/tolerability threshold drives action priority.
- Optional: exposure frequency (Fine-Kinney), quantitative exposure (OEL monitoring), ergonomics tools, psychosocial survey indices.
- Spec: matrix dimensions, descriptors, colors and action rules configurable per organization and versioned. A methodology change is a controlled document under 6.1.2.2.

### Hierarchy of controls (8.1.2)
- Elimination → Substitution → Engineering controls and work reorganization → Administrative controls including training → PPE.
- Auditors look for:
  - higher-order controls considered first
  - a recorded rationale when lower-order controls are chosen
  - secondary hazards of substitutes evaluated
- Spec:
  - Each control is tagged with a hierarchy level.
  - A justification field is mandatory when only administrative/PPE controls are used for high risks.
  - Report % of controls by level.
- Sources: [auditortrainingonline 8.1.2](https://blog.auditortrainingonline.com/blog/iso-45001-clause-8-1-2), [study guide](https://open-exam-prep.com/study-guides/iso-45001-lead-auditor/operational-planning-controls/clause-8-1-hierarchy-of-controls), [UT EHS](https://ehs.utexas.edu/working-safely/safety-programs/hierarchy-of-controls)

### MOC (8.1.3)
- Applies to temporary and permanent changes:
  - new or changed products, services and processes
  - workplace locations, work organization, working conditions, equipment, workforce
  - legal changes
  - new knowledge of hazards
  - developments in technology
- Includes reviewing the consequences of unintended changes.
- Lifecycle: Requested → Screened (MOC required? risk level) → HIRA/JHA completed → Consultation (workers/JHSC) → Approved (by risk level) → Pre-start checks (training, documents updated; in Ontario, a Reg. 851 s.7 pre-start health and safety review where triggered) → Implemented → Post-implementation review → Closed.
- Fields: change type, temporary until date, affected areas, hazards/risks before and after, required updates (documents, training, legal register, emergency plan), approvers, sign-offs.

### JHA/JSA
- Task broken into steps; hazards per step; controls per step; required PPE, permits and competence.
- Prepared with workers (5.4(b)); signed by crew.
- Versioned like controlled documents.
- Field-level JSA/Field-Level Risk Assessment (FLRA) on mobile.

### HIRA register fields
- ID; site/area/process/task/activity (routine/non-routine/emergency)
- Hazard category (physical, chemical, biological, ergonomic, psychosocial, safety/mechanical, electrical, environmental incl. climate-related heat/extreme weather)
- Hazard description; who is exposed (worker/contractor/visitor/public, counts)
- Potential harm
- Existing controls (hierarchy level); inherent L/S/score; current L/S/score
- Additional controls (owner, due, hierarchy level); residual L/S/score
- Legal requirement links; opportunity notes
- Worker participants; assessor; approval
- Review date; review trigger log; version history

### Review triggers
- Scheduled (annual, or by risk level)
- After an incident or near miss
- An MOC
- A legal change
- New hazard knowledge (e.g., new SDS)
- Audit/inspection finding
- Worker concern or work refusal
- New equipment/process
- Emergency drill lessons
- Ontario violence risk reassessment "as often as necessary"

### Lifecycle
Draft → Under review (with workers) → Approved/Active → Review due → Under revision → Superseded.

---

## 10. Monitoring: inspections, incident investigation, KPIs (9.1, 10.2, 8.2)

### 9.1.1 requirements
- Determine what is monitored and measured, including:
  - legal compliance
  - activities and operations related to hazards and risks
  - progress on objectives
  - effectiveness of controls
- Determine methods, criteria, timing, and when results are analysed and evaluated.
- Calibrate or verify monitoring equipment and retain the records.
- Retain results.

### Workplace inspections
- Ontario: the JHSC worker member inspects monthly; part of the workplace each month and the whole workplace at least annually (OHSA s.9(26)–(27)). Results go to the JHSC, and the employer must respond to written recommendations within 21 days (s.9(20)–(21)) **[verify]**.
- Template library: general workplace, forklift, ladders, first-aid kit, eyewash, fire extinguisher, electrical, ergonomics, contractor site, office/telework (the OHSA now covers telework at a private residence).
- Inspection record:
  - template version, site/area, scheduled vs actual date, inspectors (JHSC member flag)
  - per item: result (OK/deficient/N/A), finding text, photos/annotations, GPS/time stamp, risk rating, immediate correction taken
  - generated action (owner, due)
  - signatures
  - offline mobile capture
- Lifecycle: Scheduled → In progress → Submitted → Reviewed → Actions open → Closed. Overdue inspections are flagged.

### Incident management (10.2)
- Types: injury (first aid, medical aid, lost time, critical injury, fatality), occupational illness, near miss, dangerous occurrence, property damage, environmental, security/violence/harassment.
- ISO 45001 defines an incident as including near misses and events where no injury occurred.
- **Ontario reporting:**
  - critical injury/fatality: immediate notice to MLITSD and a written report within 48 h with the content prescribed by O. Reg. 420/21, copied to JHSC/HSR/union
  - scene preservation (s.51(2))
  - lost-time / medical-aid / occupational-illness notices to the JHSC/union within 4 days (s.52)
  - WSIB Form 7 within 3 business days of learning of a lost-time or health-care injury
  - all **[verify]**
- Spec: rules engine for regulatory deadlines with countdown timers.
- Workflow: Report (any worker, mobile, anonymous option) → Immediate actions/care → Classification and severity → Regulatory notification check → Investigation team assigned (supervisor + **worker rep/JHSC member**, per 5.4(g) and OHSA s.9(31)) → Evidence (photos, witness statements, timeline) → RCA → Corrective actions (§5) → HIRA update → Review/sign-off → Lessons-learned communication (7.3) → Closed.
- Fields:
  - date/time, location, people involved (role, employer incl. contractor), witnesses, activity
  - injury details (body part, nature, mechanism; restricted access for privacy, PHI segregation)
  - days lost/restricted; return-to-work (aligns with DIS 8.1.4)
  - cost
  - potential vs actual severity
  - regulatory and WSIB references
  - investigation team, causes, actions

### KPIs
- **Lagging:**
  - TRIR = recordables × 200,000 / hours worked (US OSHA convention)
  - LTIFR = lost-time injuries × 1,000,000 / hours
  - DART = days-away/restricted/transferred cases × 200,000 / hours
  - Severity rate = days lost × base / hours
  - Fatalities; WSIB claims/costs
  - Canadian employers often use a 200,000-hour base or WSIB measures. Always store and display the base.
- **Leading:**
  - near-miss reporting rate
  - inspections completed on time
  - hazard reports raised and closed
  - % training compliant
  - CAPA on time and effectiveness
  - JHSC recommendations closed
  - audits completed vs plan
  - drills completed
  - % controls at higher hierarchy levels
  - worker participation metrics
- Spec:
  - Hours-worked capture per site/month (employees and contractors separately).
  - KPI definitions configurable with targets linked to 6.2 objectives.
  - Trend charts feed management review.
- Sources: [NSC TRIR](https://injuryfacts.nsc.org/definitions/trir-total-recordable-incident-rate/), [EcoOnline frequency rates](https://www.ecoonline.com/en-us/blog/injury-frequency-rates-you-need-to-know/), [DOE TRC/DART](https://www.energy.gov/sites/default/files/2024-02/OPEX%20Awareness%20-%20Understanding%20TRC%20and%20DART%20Rates%20-%20FINAL%2002.06.2024_0.pdf), [Ontario inspections/investigations](https://www.ontario.ca/page/occupational-health-and-safety-inspections-and-investigations), [OHSA s.51 critical injury guidance](https://www.ontario.ca/document/guide-occupational-health-and-safety-act/part-viii-enforcement)

---

## 11. Worker consultation and participation (5.4)

### Requirements
- Processes for consultation and participation of workers at all levels, and of worker representatives where they exist.
- Provide mechanisms, time, training and resources; timely access to clear, understandable information.
- Remove obstacles and barriers (e.g., language, literacy, reprisal fears).
- **Consultation of non-managerial workers** on:
  - interested-party needs
  - policy
  - roles
  - how to meet legal requirements
  - objectives
  - controls for outsourcing, procurement and contractors
  - what to monitor
  - planning the audit programme
  - continual improvement
- **Participation of non-managerial workers** in:
  - consultation mechanisms
  - hazard identification and risk assessment
  - actions to eliminate hazards
  - competence requirements, training needs and training evaluation
  - what to communicate
  - control measures
  - investigating incidents and NCs and determining corrective actions

### What auditors look for
- Interviews with frontline workers: do they know how to raise concerns, and were they involved?
- JHSC minutes showing substantive input.
- Worker names on HIRA, JHA and investigations.
- Consultation on policy and audit programme.

### How software supports it
- Hazard/near-miss/suggestion reporting by any worker: mobile/kiosk/QR, anonymous option, multilingual, status feedback to the reporter.
- JHSC module:
  - membership with worker/management split and certified members
  - meeting schedule (at least every 3 months under OHSA s.9(33); virtual now allowed)
  - agenda, minutes, recommendations
  - employer 21-day written response tracking
  - inspection assignments
  - posting of minutes
- "Consultation record" object linkable to any entity (policy, document, HIRA, audit programme, MOC, objective): topic, clause 5.4 sub-item, method (meeting/survey/toolbox/committee), participants (non-managerial flag), input received, response/outcome.
- Participation fields on HIRA/JHA/investigation/MOC; a report shows % of records with worker participation.
- Surveys/pulse checks (psychosocial/45003); suggestion box with voting.
- Work-refusal log (OHSA s.43 workflow).
- Communication log: 7.4 internal and external with retention.

---

## 12. Evidence mapping, integrated systems, revision outlook

### Evidence binder practice
- Organizations keep a clause-indexed binder (now usually a digital folder or software view):
  - one section per clause 4.1–10.3
  - each listing the controlling document(s), the record types that prove it, the owner, and 2–3 current example records
  - plus the latest internal audit result for that clause
- Certification body auditors sample from it, then trace on the floor.

### Spec
- Many-to-many `EvidenceLink` (entity ↔ clause ID ↔ standard version).
- Auto-mapping rules: e.g., all MR records → 9.3; incidents → 10.2; training → 7.2; legal evaluations → 9.1.2.
- Coverage dashboard: clauses with no evidence in the last 12 months.
- "Audit room" read-only external auditor access with an expiry date.
- One-click export of the evidence pack (ZIP/PDF index) by clause, site and date range.

### Annex SL / Harmonized Structure cross-mapping
- 45001, 9001 and 14001 share clauses 4–10 and their core text, which allows one integrated audit programme, one document control, one CAPA, one MR and one legal register.
- Discipline-specific clauses:
  - 45001: 5.4, 6.1.2, 8.1.2–8.1.4
  - 14001: 6.1.2 aspects, 6.1.3 compliance obligations
  - 9001: 8.2–8.7
- The 2018 editions use the older HLS. ISO 9001:2026 (and reportedly 14001:2026) use the 2021+ HS, which:
  - adds 6.3 Planning of changes
  - says documented information "made available"
  - merges 10.1/10.3
  - includes the 2024 climate text in 4.1/4.2
- Climate amendment approved by TMB Resolution 75/2023.
- During 2026–2030 a customer may hold certificates to *different* HS generations at once. The crosswalk must therefore be versioned per standard.
- Sources: [DQS HS visualization](https://www.dqsglobal.com/en/explore/white-papers/high-level-and-harmonized-structure-visualization), [ISO JTCG climate](https://committee.iso.org/sites/jtcg/home/news/content-left-area/news-and-updates/updates-on-management-system-sta.html), [3eco](https://www.3eco.com/article/iso-announces-climate-change-amendments-for-management-system-standards/)

### ISO 45001 revision status (as of Dec 2026)
- DIS ballot closed 8 Sep 2026. FDIS and publication are expected in 2027, followed by a likely 3-year transition.
- Anticipated new capability needs:
  - occupational health process (health surveillance, access to OH services, reasonable adjustments)
  - return-to-work case management
  - planning of changes at the MS level
  - well-being metrics
- Build for these now as optional modules.
- Sources: [Advisera](https://advisera.com/articles/iso-45001-2018-vs-iso-dis-45001-2026-main-differences/), [DNV revision page](https://www.dnv.com/assurance/Management-Systems/new-iso/transition/revision-iso-45001/), [LRQA ballot open](https://www.lrqa.com/en-au/latest-news/iso-45001-revision-update-dis-ballot-now-open/)

### Climate amendment in software
- Context register entry type "Climate change relevance determination" with fields: relevant Y/N, rationale, linked hazards (heat stress, extreme weather, wildfire smoke, flooding, vector-borne disease, emergency planning), linked interested-party requirements, review date.
- Auditors will ask to see it.

---

## Cross-cutting requirements for the spec writer

- **Immutable audit trail** on all records: who, what, when, before/after. Records must be protected from unintended alteration (7.5.3).
- **E-signatures** with timestamp for approvals, acknowledgements and sign-offs.
- **Role-based access**, with privacy segregation for medical and injury data (Ontario privacy expectations; PHIPA may apply to health information held by health information custodians **[verify applicability]**).
- **Unified action/task engine** shared by audits, inspections, incidents, MR, legal, MOC and gap analysis. Each action carries source, clause, owner, due date, hierarchy level, implementation and effectiveness steps.
- **Configurable** scales, templates, frequencies, reminders and escalation.
- **Multi-site** support; contractor portal.
- **Offline mobile** capture.
- **Versioned standards library** with clause crosswalks: 45001:2018+A1:2024 → 45001:2027; CSA Z45001-19; 9001:2015/2026; 14001.
- Exports: evidence pack, gap report, audit report, MR minutes, legal register, training matrix.

## Caveats
- Clause numbers cited from ISO/IEC 17021-1 §9.6.x, IAF MD 22, and the Ontario OHSA ss.9(20)/(33), 51–52 and WSIB timing are from memory or secondary sources. Verify them against the official texts and e-Laws before writing them into requirements.
- Certification body NC deadlines (30/60/90 days, 3 months) vary by certification body. Make them configurable per CB contract.
- Maturity scales and effectiveness waiting periods are industry convention, not ISO requirements.


---

# Ontario COR (IHSA COR® 2020) + ISO 45001 + Ontario OHS compliance: research report for an OH&S software specification

**Research date:** 11 Dec 2026.

**How it was sourced.** Primary sources were read in full text wherever possible:
- the IHSA COR 2020 Program Guideline, Audit Tool, Audit Handbook and Standard, downloaded from ihsa.ca;
- e-Laws consolidations, downloaded as Word documents, of the OHSA, O. Reg. 213/91, Reg. 851, Reg. 834, O. Reg. 420/21, O. Reg. 297/13, Reg. 833, Reg. 860, O. Reg. 381/15, O. Reg. 632/05, O. Reg. 480/24, the ESA and the WSIA;
- pages from Ontario.ca, WSIB and the City of Toronto.

Items I could not confirm from an official source are marked **[UNVERIFIED]**.

---

## 1. COR in Ontario

### 1.1 Administration, standard version, status
- **Who runs it.** IHSA (Infrastructure Health & Safety Association) is the "Authority Having Jurisdiction" for granting COR® in Ontario.
  - COR® is a national trademark endorsed by the Canadian Federation of Construction Safety Associations (CFCSA). IHSA is a member.
  - COR® is voluntary. It started in Alberta and is mostly used in construction, but it can apply to any industry.
- **Current standard: IHSA COR® 2020.** No newer standard (e.g., a "COR 2025") was found. Current document versions:
  - COR 2020 Standard: v1.1, Feb 2020.
  - Audit Tool: v2.0, Oct 2022.
  - Audit Handbook: 07/20.
  - Program Guideline: v1.1, **May 2025** (the governing process document).
- **Transition from COR 2015.**
  - Initial internal audits submitted after 1 Dec 2021 must use COR 2020.
  - External audits after 1 Oct 2022 use COR 2020.
  - IHSA planned to complete the transition "by 2025".
- **All audits are submitted through AuditSoft**, IHSA's mandated electronic audit tool.
  - The Guideline says alternate submission methods, such as a cloud-based system, need IHSA pre-approval (email cor@ihsa.ca).
  - **Spec implication:** to submit straight from your product, you need IHSA approval. Otherwise the product should export evidence packages that can be uploaded to AuditSoft.
- **Provincial accreditation.**
  - The Chief Prevention Officer (CPO) of the Ministry of Labour, Immigration, Training and Skills Development (MLITSD) accredits OHSMS standards under OHSA s.7.6.1 for the Supporting Ontario's Safe Employers (SOSE) program.
  - As of Oct 2025 the accredited standards are: ISO 45001:2018, CSA Z45001-19, **IHSA COR™ 2020**, RC14001:2023 and RCMS:2023.
  - **New:** OHSA s.7.6.1(4), added by S.O. 2025 c.13 Sched. 4 (in force 27 Nov 2025), states that CPO-accredited systems "are equivalents and shall be treated as such for any purpose for which they are required".
  - New regulation-making powers (s.70(2) paras 57–58) cover procurement/tendering equivalency and record-keeping for accredited systems used on projects. No such regulation was found yet **[UNVERIFIED: whether one has been filed]**.

Sources: https://www.ihsa.ca/cor ; https://www.ihsa.ca/pdfs/cor/2020/cor-2020-program-guideline.pdf ; https://www.ihsa.ca/pdfs/cor/2020/cor-2020-standard.pdf ; https://www.ihsa.ca/pdfs/cor/2020/cor-2020-audit-tool.pdf ; https://www.ihsa.ca/cor/internal-external-audit ; https://www.ontario.ca/page/supporting-ontarios-safe-employers-program ; https://www.ontario.ca/laws/statute/90o01

### 1.2 The 14 elements of COR 2020: audit points and requirements

**Common pattern in every element** (Audit Handbook, "Evidence Tips"):
1. A **policy statement** for the element that is current and signed/dated by senior management (usually 2 pts).
2. A **written procedure** containing a list of mandatory items. Each item scores 1 pt, so this works as a checklist.
3. **Implementation questions**, verified by documentation, interview and/or observation.
4. A final question: "documents and records maintained as per 1.2 Document & Record Control".

Questions marked "*" are **legislated (LQ)** and must score 100%. **Total: 554 points.**

| # | Element (pts) | What the procedure and implementation must show (summary) |
|---|---|---|
| 1 | **Health & Safety Policy and Document & Record Control** (37: 1.1 = 26, 1.2 = 11) | **OHS policy**, which must:<br>• commit senior management to set and review OHS objectives and to continual improvement<br>• commit to a safe and healthy workplace and to compliance with legal and other requirements<br>• commit to consultation and co-operation with workers<br>• refer to a program covering the responsibilities of workplace parties, and recognize workers' right to a safe workplace<br>• be signed by the president/CEO/local senior management<br>• be **current\***, **posted\***, **reviewed at least annually\*** (LQ), and communicated and understood (interviews)<br>**Document/record control procedure:** roles; required documents; approval before issue; review, update and re-approval; change and revision tracking; current versions at point of use; external-origin documents; obsolete-document control; record identification and retention; privacy and confidentiality; legibility. |
| 2 | **Hazard Assessment, Analysis & Control** (52) | Policy, plus a procedure covering:<br>• roles; competencies of assessors; involvement of competent parties (workers, supervisors, maintenance, engineering, suppliers)<br>• routine and non-routine work and human factors; hazard reporting<br>• risk assessment before tasks, when equipment/material/process changes, and when the OHSMS changes<br>• review triggers (after investigations, project phase changes) and **at least annual review**<br>• hazards originating outside the workplace; legal requirements; design/layout/ergonomics<br>• a **standardized risk-rating system used before and after controls**; a **critical task list**; specific forms<br>Implementation: assessments done and approved for all operations; updated; worker involvement; risks ranked pre- and post-control; critical task inventory; controls referenced and communicated; controls implemented (observation). |
| 3 | **Controls** (39) | Policy, plus a procedure covering: roles; senior-management approval of all controls; management and worker involvement; **hierarchy of controls** (elimination → substitution → engineering → administrative → PPE); legal requirements, standards and manufacturer instructions; forms; communication; availability at point of use.<br>Implementation: controls (safe work practices and safe job procedures) documented and approved; reflect real activities; follow the hierarchy; communicated, understood, available, followed; workers participate in development and review. |
| 4 | **Procurement & Contractor Management** (26) | Policy, plus a procedure covering: roles; contractors must do hazard assessment and controls (per Elements 2/3); OHS criteria to **select, monitor and evaluate** contractors and service providers (two-way hazard competency); communicating changes; the organization **leads coordination on multi-employer sites**; evaluation forms.<br>Implementation: criteria followed; contractors monitored and evaluated; changes communicated. |
| 5 | **Company Rules** (18) | Policy, plus a procedure covering: roles; standard and site-specific rules; rules written and posted or given to each employee; rules explained so they are understood; **consistent enforcement**; a **progressive discipline procedure**.<br>Implementation: written, posted, understood, consistently enforced. |
| 6 | **Personal Protective Equipment** (32) | Policy, plus a procedure covering: roles; activities requiring PPE documented; selection criteria; fit, care and use rules; provision; **inspection and maintenance per manufacturer and legislation**; use by management, workers, subcontractors and suppliers; PPE inspection forms.<br>Implementation includes **6.8 PPE inspections (LQ\*)**. |
| 7 | **Preventative Maintenance** (29) | Policy, plus a procedure covering: roles; **inventory of items** (owned, leased, rented); PM schedules; manufacturer and legislated requirements; records incl. corrective actions; qualifications of maintainers; **removal of overdue or defective items from service**; forms or software for scheduling and tracking.<br>Implementation: inventory; schedules; PM performed per plan; corrective action recorded; competent maintainers; defective and overdue equipment tagged out. |
| 8 | **Training & Communication** (66: 8.1 Training = 42, 8.2 Communication = 24) | **Training procedure:** roles; competencies per task/role; competent in-house trainers; **training needs analysis** (legislated requirements, levels of responsibility, language and literacy, OHSMS awareness); training before the task; **orientation** before starting work (new, young, returning, change of role; mandatory for all); administration; **evaluation of learning**; records.<br>Implementation includes **8.1.6 legislated training received (LQ\*)**.<br>**Communication procedure:** roles; **senior management holds an organization-wide OHS meeting with all employees at least annually**; communication suited to language and literacy; worker input; receiving, documenting and responding to internal and external OHS communications; **toolbox/tailgate talks**; attendance, agenda and minutes forms; records. |
| 9 | **Workplace Inspections** (37) | Policy, plus a procedure covering: roles; workplace inspections with corrective actions; **pre-use inspections** of vehicles, machines, tools and equipment; **frequencies and responsible persons**; worker participation; legislated requirements (e.g., Reg. 1101 first aid) and manufacturer requirements; what to inspect; forms; communicating results to senior management.<br>Implementation includes **9.4 frequencies adhered to\***, **9.5 assigned personnel inspect\*** and **9.6 pre-use inspections\*** (all LQ). Also: deficiencies corrected in a timely manner; results communicated. |
| 10 | **Investigations & Reporting** (39) | Policy, plus a procedure that "at minimum meets legislated requirements": roles for reporting incidents **including near misses**; timely investigation; training in legal and internal reporting; mitigating further consequences; **root causes**; corrective and preventive actions (CAPA); communicating results; **measuring CAPA effectiveness**; forms; records.<br>Implementation: procedure followed; awareness (interviews); investigators trained; CAPA identified, implemented, communicated and its effectiveness measured. |
| 11 | **Emergency Preparedness** (55) | Policy, plus a procedure covering:<br>• emergencies linked to the hazard assessments; response plans with roles; input from interested parties; resources<br>• emergency equipment in place, marked, inspected and maintained<br>• **first aid** (stations, supplies, qualified first aiders, transport to medical care); emergency communication system<br>• role-based training; **drills/testing with records and corrective actions**; **annual review**; communication to workers, visitors, contractors, emergency services, authorities and the community; forms<br>**LQ items:** 11.6 first aid inspections, 11.9 alarm/communication system, 11.11 fire extinguishers at marked locations, 11.13 extinguisher inspection, 11.14 transport of injured worker, 11.15 first aid stations, **11.16 qualified first aiders on every shift**. |
| 12 | **Statistics & Records** (25) | Policy, plus a procedure covering: roles; measuring OHS performance at a specified frequency (**at least annually**); qualitative and quantitative measures; **leading and lagging indicators**; comparison with past performance; trend analysis; **analysis of first aid treatment records**; results communicated; forms or software.<br>Implementation: OHS summaries; measurement; comparison; trends; first aid analysis; communication. |
| 13 | **Legislation & Other Requirements** (23) | Policy, plus a procedure covering: roles; identifying applicable legislation, standards and other requirements; compliance methods; keeping documents current; **posting/availability at each workplace**; **evaluation of compliance at planned intervals with retained records**; forms.<br>Implementation includes **13.5 legislation available/posted\*** and **13.6 posting requirements met\*** (LQ). |
| 14 | **Management Review & Management of Change** (76: 14.1 = 53, 14.2 = 23) | **Management review procedure (at least annual):**<br>• Inputs: effectiveness of all elements; status of prior actions; internal and COR audit results; compliance evaluations; worker/JHSC/HSR consultation results; external communications; OHS performance; whether objectives were met; incident and CAPA status and trends; changes in law or technology; **barriers to worker participation**; recommendations.<br>• Outputs: policy updates; **measurable OHS objectives**; action plan; resources; OHSMS revisions; barriers removed; communication of objectives to all employees.<br>**MOC procedure** triggered by: changes in legal requirements; significant changes in process, controls, equipment, organization or location; new products, processes or services; new OHS knowledge or technology. Element 2 and 3 processes are then applied, plus information and training. |

The COR 2020 Standard also requires a documented **internal audit** policy and procedure (Standard s.4.4), covering:
- frequency, responsibilities and reporting;
- verification of OHSMS implementation;
- auditor competence and selection;
- communication of results;
- handling of good practices, nonconformities and continual improvement;
- worker consultation.

Sources: Audit Tool v2.0 (https://www.ihsa.ca/pdfs/cor/2020/cor-2020-audit-tool.pdf) ; Standard (https://www.ihsa.ca/pdfs/cor/2020/cor-2020-standard.pdf)

### 1.3 Scoring (verified)
**Pass benchmarks** (same for the initial internal, external and maintenance audits; Program Guideline §2.3 and Audit Handbook):
- **≥80% overall**;
- **≥65% on every element** (not 50%);
- **100% on every legislated (\*) item**.
- **Correction to the brief:** the per-element minimum is 65%, not the 50% the brief suggested.

**Scoring mechanics:**
- **N/A items:** enter full score and justify; IHSA adjusts.
- **Question types:** some score 0 or full only ("all or nothing"); others allow partial scores. Split cells mean two verification techniques, each scored.
- **Interview scoring:**
  - All-or-nothing interview questions need **≥51% positive** responses from management and workers combined.
  - Partial-score interview questions: ≥51% earns 1 point; **≥75% earns full marks**.
- **Evidence sampling:** **three consecutive samples of evidence** per records-based question. Evidence must have been created **within the 12 months before submission**.
- **Cross-referencing:** the reviewer considers only evidence that is cross-referenced in the "Auditor's Notes" to the specific question (document title or page). Supporting docs should be highlighted and tagged with the element/question number.
  - **Spec implication:** evidence-to-question tagging and export.
- **Appeals:** within 5 business days, three levels. Initial internal audits cannot be appealed.

Sources: Program Guideline; Audit Handbook (https://www.ihsa.ca/pdfs/cor/2020/cor-2020-audit-handbook.pdf)

### 1.4 Audit protocol and sampling
- **Three verification techniques:** documentation review (done first), then interviews and observation.
- **Interviews** are one-on-one (no group interviews), with a cross-section chosen from the org chart. Each takes about 30 minutes. The employer must provide a professional translator if there are language barriers.
- **Audit Interview Ratio Table (COR 2020):**

| Employees | Managers/supervisors | Workers | Total |
|---|---|---|---|
| 1–10 | 2 | 5 | 7 |
| 11–25 | 2 | 6 | 8 |
| 26–50 | 3 | 7 | 10 |
| 51–100 | 4 | 9 | 13 |
| 101–200 | 5 | 14 | 19 |
| >200 | 6 | 24 | 30 |

- **Worksite observation minimums** (the main office/shop is always added):

| Active sites | Sites to visit |
|---|---|
| 1 | 1 |
| 2 | both |
| 3–4 | ≥2 |
| 5–8 | ≥3 |
| 9–30 | ≥ one-third |
| 30+ | contact IHSA |

- The audit must represent all activities at typical peak times.
- **Audit Summary Report:** organization description (employees, workplaces, interviews), significant positives, element-by-element strengths and improvement areas, and a recommendation for a corrective action plan (CAP).

Source: Audit Handbook

### 1.5 Certification process (Program Guideline May 2025)
1. **Eligibility.**
   - An active Ontario WSIB account in good standing.
   - Each WSIB account registers and certifies separately (IHSA advises on cases where one OHSMS covers several accounts).
   - A designated senior management representative.
   - The OHSMS must have been **in place at least 1 year** before the initial internal audit.
2. **Apply** with the online COR Application Form. Registration confirmation can be used for bidding.
3. **Training** (IHSA). The senior management representative takes **COR® Essentials**. At least one **permanent full-time** employee (internal auditor) takes:
   - COR® Essentials;
   - **Basic Auditing Principles**;
   - **COR® Internal Auditor**;
   - **Introduction to Hazard & Risk Management**.

   Notes:
   - IHSA recommends training more than one internal auditor.
   - Exemptions are possible only for Essentials and Basic Auditing Principles, with transcripts from CFCSA or lead-auditor providers dated within 3 years.
   - IHSA FAQ fees (plus HST): eLearning $68.10 per course per person; AuditSoft licence $306; Audit Assessment fee $368.
   - The brief mentions "Health & Safety Leadership training". It is **not** a current mandatory COR step **[not found as a requirement]**.
   - Optional supports: five one-day COR workshops, free COR 2020 orientations and info sessions, IHSA Associate Consultants.
4. **Build and implement the OHSMS**, keeping 12 months of records.
5. **Initial internal audit** submitted through AuditSoft. The senior management representative signs off.
6. **IHSA review.**
   - IHSA does an administrative pre-assessment, then a detailed desk review **within 60 days**.
   - If benchmarks are not confirmed, the organization gets a written report and **≤6 months** to correct (CAP approved by IHSA) **and complete the external audit**. Otherwise it restarts.
7. **External audit** by an IHSA-approved external/associate auditor.
   - The auditor cannot have consulted for the firm.
   - The audit plan is approved by IHSA (up to 21 days).
   - Pre- and post-audit meetings with sign-off.
   - If the audit fails, a CAP and **re-audit within 6 months**, at the employer's cost.
   - To be certified by 1 January, the external audit must start by 1 October.
8. **QA and certification.**
   - IHSA reviews every external report.
   - External auditors are evaluated annually.
   - IHSA may **spot-check** certified firms at any time. If corrective action is needed, it must be implemented within 90 days.
   - The certificate date becomes the **anniversary date**.

Sources: https://www.ihsa.ca/cor-steps ; https://www.ihsa.ca/COR/COR-FAQs.aspx ; Program Guideline

### 1.6 Maintenance and recertification
- **Validity.** The certificate is valid **3 years** if the firm gets a **Letter of Good Standing (LOGS)** in years 2 and 3.
- **Annual internal maintenance audit (years 2 and 3).** Done by the trained internal auditor and submitted **≥60 days before the anniversary date**. Same 80/65/100 benchmarks.
- **If the maintenance audit fails:** a CAP, with deficiencies corrected **within 90 days after the anniversary**.
  - No LOGS within **30 days** after the anniversary: status shows "**pending**" on IHSA's site (still treated as certified).
  - No LOGS within **90 days**: **certification is lost** and the process restarts.
- **Recertification (year 4 = year 1 of the new cycle).**
  - Re-register with the application form.
  - A year-1 internal audit is done but **not submitted** to IHSA. It is given to the external auditor.
  - New external audit; IHSA recommends starting **60–90 days before the anniversary**.
  - Same 30-day "pending" and 90-day loss rules.
- **Personnel changes.** If the senior management representative or internal auditor leaves, appoint and train a replacement and notify IHSA.
- **Spec implications:**
  - an anniversary-driven compliance calendar (T−60 submission, T+30 and T+90 escalations);
  - CAP tracking with due dates;
  - tracking of internal auditor and senior management representative qualifications.

### 1.7 Small business
- Ontario has **no separate small-employer COR** (no SECOR-equivalent like Alberta's). **[Not found on IHSA]**
- Small firms use the same standard. Scaling comes from the interview table (1–10 employees: 7 interviews) and site sampling.
- IHSA publishes small-business case studies (e.g., Il Duca Contracting, under 20 workers).
- Source: https://www.ihsa.ca/IHSA-Health-Safety-Magazine/IHSAV231/The-benefits-of-COR-for-small-businesses.aspx

### 1.8 ISO 45001 relationship
- **Direction of equivalency.** IHSA grants **ISO 45001:2018 → COR 2020 equivalency**, and now *only* for ISO 45001:2018. The applicant submits:
  - the equivalency form;
  - an ISO 45001 certificate bearing the insignia of an **IAF-recognized accreditation body**;
  - the most recent ISO audit report showing **representative Ontario operations in scope** (FAQ: with in-person observations).
- First-time firms must also file the COR application. IHSA says it is "in discussion with MLITSD regarding the criteria", so the equivalency criteria may change.
- **Alignment claims.**
  - COR 2020 adds ISO-style clauses: management review, MOC, legal register and compliance evaluation, document control, worker consultation and participation, objectives, CAPA effectiveness.
  - Both are CPO-accredited SOSE standards.
  - I found **no IHSA statement that COR 2020 is formally "aligned to ISO 45001"**. A 2020 trade article was titled "COR changes to align with Provincial accreditation standard" (link now 404). **[Characterize as "aligned with the CPO accreditation standard"; ISO alignment UNVERIFIED]**
  - There is **no COR → ISO equivalency**. An ISO 45001 certification still needs its own accredited certification-body audit.
- **ISO 45001 items to support beyond COR** (from my knowledge of ISO 45001:2018, not re-verified here):
  - context and interested parties (4.1–4.2) and OHSMS scope (4.3);
  - OH&S **risks and opportunities** (6.1.1) as well as hazards;
  - consultation **and participation of non-managerial workers** (5.4);
  - competence (7.2) and awareness (7.3);
  - documented information (7.5);
  - procurement, contractors and outsourcing (8.1.4);
  - internal audit **programme** (9.2);
  - nonconformity and corrective action (10.2).
- Sources: https://www.ihsa.ca/cor-iso-equivalency ; Program Guideline §6 ; FAQ.

### 1.9 WSIB Health and Safety Excellence program (HSEp) and SOSE
- **HSEp** (WSIB; 2025 manual):
  - 3 levels (foundation, intermediate, advanced) and **41 topics**.
  - Up to 5 topics per action plan; a 12-month plan cycle.
  - **$1,000 per approved action plan**, plus **premium rebates** (Schedule 1) based on topics completed and prior-year premiums.
  - Topics are validated by WSIB online or on site.
  - Only **new** initiatives qualify; improving existing programs does not.
  - 2025 enhancements: simplified rebate structure, psychological health and safety topics, a small-business pathway.
- **Relationship to COR.** There is no automatic rebate for COR.
  - Firms already certified to **COR 2020, CSA Z1000:14 or ISO 45001:2018** may only pick topics that are new to them: RTW plans/program, control of hazards, CSR, external audit, internal audit, networking, psych H&S 1 and 2, workplace health promotion.
  - IHSA's FAQ says an OHSMS must be in place ≥1 year before applying for COR, and HSEp is a common on-ramp.
- **SOSE recognition** (CPO). Employers with an accredited OHSMS (incl. COR 2020) that pass a third-party audit, meet compliance criteria and show worker participation / Internal Responsibility System (IRS) can apply for CPO recognition.
  - Annual reporting to the CPO is required.
  - Recognized employers may be eligible for **WSIB financial incentives**.
  - SOSE does **not** change MLITSD enforcement.
- Sources: https://healthandsafety.wsib.ca/sites/default/files/2024-12/HSEp_ProgramManualENG_2025FINAL.pdf ; https://www.wsib.ca/en/healthandsafety ; https://www.ontario.ca/page/supporting-ontarios-safe-employers-program ; https://www.ihsa.ca/HealthAndSafetyExcellenceProgram

### 1.10 Reciprocity (CFCSA)
- A firm that **regularly works in Ontario must get COR through IHSA**.
- An out-of-province COR holder **not active in Ontario** (checked against WSIB records) can get a **COR Letter of Reciprocity, valid 1 year, for bidding only**. The request goes through the home CFCSA member association.
- If it wins work and the buyer requires Ontario COR, the firm registers, takes the training (exemption form; extra training usually needed), and completes internal and external audits.
- Sources: https://www.ihsa.ca/cor-reciprocity ; Program Guideline §5

### 1.11 Procurement requiring COR / OHSMS certification
- **City of Toronto** (page updated 28 Feb 2025). Effective **31 Mar 2025**, an OHSMS certificate is **mandatory for all construction contracts regardless of value**, at qualification and **maintained for the contract duration**. Accepted:
  - IHSA COR 2020 (out-of-province COR also needs an IHSA Letter of Reciprocity);
  - an MLITSD SOSE certificate;
  - ISO 45001:2018 from an IAF-recognized accredited certification body.

  Subcontractors don't need certification but must meet the certified constructor's program. The City may request the audit report.
- **Infrastructure Ontario.** COR has been required for AFP major-project RFQs since Sept 2016, and on direct-delivery real estate projects (registration required from 1 Apr 2017). Check current RFQ terms.
- **City of Ottawa.** A phased OHSMS requirement announced in 2020: tenders over $10M first, with all work by 2026. Accepted: COR 2020, ISO 45001:2018 or CSA Z45001-19. **[UNVERIFIED: current Ottawa tender terms]**
- **Others named by IHSA and buyers:** Metrolinx, TTC, GTAA (Pearson), Brampton (≥$5M from Jan 2021), Mississauga (phased), Peel Region. IHSA keeps an "Organizations that require COR" list.
- Sources: https://www.toronto.ca/business-economy/doing-business-with-the-city/understanding-the-procurement-process/occupational-health-safety-management-system-certificate/ ; https://www.infrastructureontario.ca/en/news-and-media/news/general-news/cor-certification-to-be-required-on-direct-delivery-real-estate-projects/ ; https://www.link2build.ca/news/posts/ottawa-to-adopt-ohsms/ ; https://www.metrolinx.com/en/about-us/doing-business-with-metrolinx/cor-implementation ; https://www.ihsa.ca/pdfs/cor/Organizations-that-Require-COR.pdf

---

## 2. Ontario legal register: core contents

### 2.1 OHSA (R.S.O. 1990, c. O.1)
Current e-Laws consolidation: from 27 Nov 2025; last amended by S.O. 2025 c.13 Sched. 4.

**Definitions and scope**
- **s.1 definitions:**
  - "competent person": qualified by knowledge, training and experience to organize the work; familiar with the OHSA and regulations; knows the potential or actual dangers.
  - "workplace harassment" and "workplace sexual harassment" now include conduct "**virtually through the use of information and communications technology**" (Bill 190, in force 28 Oct 2024).
- **s.1(5)** defines "readily accessible electronic format" for postings.
- **s.3(1.1):** the OHSA applies to **telework in private residences**.
- "Industrial establishment" now excludes offices in a private residence.

**Health and safety representative (s.8)**
- Required where no JHSC is required and **more than 5 workers** regularly work there.
- Inspects **monthly**. If that is impractical, inspects **at least annually, with part of the workplace each month** (s.8(6)–(7)).

**JHSC (s.9)**
- Required at **20+ workers** regularly employed, under an s.33 order, or where a designated-substance regulation applies.
- Size: ≥2 members if under 50 workers; ≥4 members at 50+.
- **≥1 certified member on each side** (s.9(12)).
- Must respond in writing to recommendations **within 21 days**, with a timetable or reasons (s.9(20)–(21)).
- **Minutes** kept and available to inspectors (s.9(22)).
- **Inspections:** a designated worker member (certified if possible) inspects **monthly**, or annually with part each month on a **committee-set schedule** (s.9(23)–(28)). Hazards are reported to the committee (s.9(30)).
- Worker members investigate deaths and critical injuries (s.9(31)).
- Member names and work locations are posted physically or electronically (s.9(32)).
- Meets **at least every 3 months**; **meetings may be held virtually** (2024 amendment).
- Members are paid for certification time (s.9(36)).

**Worker trades committees (s.10)**
- Required on projects of 50+ workers lasting 3+ months. The Minister can now alter their composition (2024 c.41).

**Washrooms and constructor duties**
- **s.23.1 (constructor) and s.25.3 (employer):** washrooms kept **clean and sanitary**, with **cleaning records**. In force **1 Jul 2025** per the e-Laws amendment table.
- **O. Reg. 480/24:** the record is posted at the washroom or electronically and shows the **date and time of the two most recent cleanings**. Some secondary sources cite 1 Jan 2026 for O. Reg. 480/24. **[Confirm the in-force date]**

**Employer duties (s.25)**
- s.25(1): equipment, materials and protective devices provided and maintained; **PPE proper fit** (s.25(1)(b.1)); prescribed measures carried out; structural capacity.
- s.25(2):
  - (a) information, instruction and supervision;
  - (c) appoint **competent** supervisors;
  - (d) acquaint workers with hazards;
  - (e) assist and co-operate with the JHSC/HSR;
  - (h) every precaution reasonable;
  - (i) **post the OHSA and ministry explanatory material** (English + majority language) physically or electronically;
  - (j) **written OHS policy reviewed at least annually** and a program to implement it (not required at ≤5 workers, s.25(4));
  - (k) **post the policy**;
  - (l)–(m) share OHS reports with the JHSC/HSR and workers;
  - (n) notify a Director of structural inadequacies identified by the JHSC/HSR.
- **s.25.2 naloxone** (Working for Workers Act 2022): where the employer is aware or ought to be aware of opioid-overdose risk, it must provide and maintain a **naloxone kit** in the charge of a **trained worker** nearby while workers are present.

**Supervisor, worker, owner, director duties**
- **s.27 supervisor:** ensure compliance and use of protective devices; advise workers of hazards; give written instructions; every precaution reasonable.
- **s.28 worker:** comply; use and wear PPE; report defects, hazards and contraventions; no reckless conduct.
- **s.29.1 owner:** washroom access for **delivery workers** (Working for Workers Act 2021).
- **s.30:** designated substances list before project tendering.
- **s.32:** directors and officers must take all reasonable care.

**Violence and harassment (Part III.0.1)**
- s.32.0.1: written workplace violence and harassment policies, **reviewed at least annually**, posted (paper or electronic) where 6+ workers.
- s.32.0.2: violence program (risk controls, summoning help, reporting, investigation).
- s.32.0.3: **violence risk assessment** and reassessment; results given to the JHSC/HSR.
- s.32.0.4: domestic violence.
- s.32.0.5: information about persons with a history of violence.
- s.32.0.6: **harassment program**, developed in consultation with the JHSC/HSR (reporting incl. alternate reporting, investigation, confidentiality, disclosure of results).
- s.32.0.7: investigation; written results to both parties; **annual program review**.
- s.32.0.8: information and instruction to workers.
- s.55.3: an inspector can order a third-party harassment investigation.

**Hazardous materials and physical agents**
- **s.37–42:** hazardous materials and physical agents.
- **s.42(3):** WHMIS instruction and training **reviewed at least annually** with the JHSC/HSR.

**Notices, enforcement, penalties**
- **s.51–53.1** notices: see §3.
- **Penalties (s.66):**
  - individuals: up to $500,000 and/or 12 months;
  - corporations: up to **$2,000,000** (2024 c.41), with a **$500,000 minimum** for a second offence causing death or serious injury within 2 years;
  - directors and officers (s.32 breach): up to $1.5M.
- **s.69.1 administrative monetary penalties.** Expanded framework in force 27 Nov 2025; amounts are set by regulation. **[Check for an AMP regulation]**
- **s.22.0.1:** WSIB **defibrillator reimbursements** (2025, in force 27 Nov 2025; criteria by regulation).

**Accreditation and training standards (CPO)**
- s.7.6.1(4): OHSMS equivalency for procurement (see §1.1).
- s.7.2.1: CPO equivalency criteria for out-of-province training.
- s.7.8: CPO training policies (2024 c.41).

### 2.2 Key regulations (verify the applicable sector set)
- **O. Reg. 213/91 Construction Projects** (consolidated from 20 Apr 2026). Highlights:
  - s.26 fall protection hierarchy; s.26.2 equipment-specific training;
  - **s.27.1 defibrillators** (O. Reg. 157/25): projects with **≥20 workers** lasting **≥3 months** need an AED, **quarterly inspection** with a dated and signed record kept with the AED, and a CPR/AED-trained worker present at all times;
  - s.28.1 **menstrual products** (≥20 workers, ≥3 months; O. Reg. 190/24);
  - s.29 toilets within 90 m horizontal / 9 m vertical, **servicing records for 6 months** (O. Reg. 482/24).
- **Reg. 851 Industrial Establishments.** s.7 pre-start health and safety reviews; s.51 lifting devices examined by a competent person before first use and **at least annually**, with a signed record.
- **O. Reg. 67/93 Health Care and Residential Facilities.** Written measures and procedures, reviewed at least annually, and training. **[Annual review per my prior knowledge; not re-read]**
- **O. Reg. 297/13 Awareness and Training.**
  - Worker awareness training "as soon as practicable".
  - **Supervisor awareness training within one week** of starting as a supervisor.
  - Records required; proof given to the worker on request, including within 6 months after they leave.
  - JHSC certification training is paid by the employer.
  - **Working at Heights** (CPO-approved program and provider; **valid 3 years**; record fields: worker name, provider, completion date, program name; available to inspectors).
- **O. Reg. 420/21 Notices and Reports under ss.51–53.1** (verified number; in force 1 Jul 2021; replaced Reg. 834, which is now revoked). It contains the **critical injury definition**, report contents, s.53 prescribed incidents, the engineer's opinion within 14 days, **3-year record retention**, and online submission.
- **Reg. 833 Control of Exposure to Biological or Chemical Agents** (OELs; amended 2026 by O. Reg. 113/26).
- **Reg. 860 WHMIS.**
- **O. Reg. 381/15 Noise.** 85 dBA Lex,8 limit; hierarchy of controls; hearing protection devices (HPD) and training.
- **O. Reg. 632/05 Confined Spaces.**
  - Program, written assessment by a qualified person, plan, training records, **entry permit per entry**, atmospheric testing.
  - **Records:** non-project workplaces keep for the longer of **1 year** or the **two most recent of each kind** per space. Projects keep **1 year after the project ends**.
- **O. Reg. 480/24 Washroom cleaning records.**
- **O. Reg. 490/09 designated substances**; Reg. 278/05 asbestos on construction projects and in buildings; O. Reg. 474/07 Needle Safety; Reg. 859 Window Cleaning; O. Reg. 629/94 Diving; Reg. 854 Mines. Include as applicable. **[Not re-read]**
- **WSIA (S.O. 1997 c.16, Sched. A)** and **R.R.O. 1990 Reg. 1101 First Aid Requirements:**
  - first aid station with box, **Form 82 "In Case of Injury" poster**, inspection card and list of first aiders;
  - box inspected **quarterly**;
  - first aider requirement: ≤5 workers per shift, Basic (8 h); ≥6 per shift, Intermediate (16 h);
  - certificates valid **3 years**;
  - first aid treatment **records** **[treatment-record requirement per Reg. 1101 s.5, from my prior knowledge; the WSIB page doesn't state it]**.
  - **WSIB Modernized First Aid Program, 22 Jun 2026:**
    - Reg. 1101 itself is **unchanged**;
    - training now aligned to **CSA Z1210:24**;
    - "Emergency" renamed "**Basic**", "Standard" renamed "**Intermediate**";
    - 65 approved providers displaying a badge;
    - CSA Z1210-compliant certificates from other provinces accepted;
    - certificates issued up to 21 Jun 2026 stay valid until expiry.

### 2.3 Working for Workers Acts: OHS-relevant amendments (verified in OHSA/regulation text)
- **2021 (S.O. 2021 c.35; "WfW 1"):** s.29.1 delivery-worker washroom access; ESA **disconnecting-from-work policy** (25+ employees).
- **2022 (c.7):** s.25.2 **naloxone kits** (in force 1 Jun 2023 **[date from prior knowledge]**); higher fines and director/officer fines; ESA **electronic monitoring policy** (25+ employees).
- **2023 (Bill 79, c.10) [content not re-verified here]:** raised corporate fines toward $2M **[the $2M max now appears via 2024 c.41]**; construction washroom and menstrual product rules came through regulations (O. Reg. 190/24; O. Reg. 61/23 toilet provisions).
- **2024 "Five" (Bill 190, c.19; Royal Assent 28 Oct 2024):**
  - virtual harassment;
  - telework coverage;
  - **electronic posting** (s.25(2)(i), (k); s.32.0.1);
  - **virtual JHSC meetings**;
  - washroom cleanliness and records (in force 1 Jul 2025);
  - ESA: **no sick note for the 3-day ESA sick leave** (s.50(6.1)).
- **2024 "Six" (c.41; 19 Dec 2024):** $2M corporate maximum and repeat-offence minimum; CPO training policies and out-of-province training equivalency; worker trades committee orders; CPO data collection. ESA long-term illness leave appears in the current ESA **[confirm the source Act]**.
- **2025 "Seven" (c.13 Sched. 4; in force 27 Nov 2025):** **OHSMS equivalency (s.7.6.1(4))**; procurement regulation powers; **AMPs (s.69.1)**; WSIB AED reimbursement (s.22.0.1).
- **ESA touchpoints for an OHS register:**
  - ESA poster given to each employee within 30 days;
  - disconnecting-from-work and electronic-monitoring policies (25+ employees on 1 January, in place by 1 March, retained 3 years after they cease);
  - leave records (sick, long-term illness, etc.);
  - hours of work and rest limits (fatigue risk).

### 2.4 Tracking legislative updates and evaluating compliance
**Sources to monitor:**
- **e-Laws** (https://www.ontario.ca/laws): consolidated law with "Consolidation Period" and "Section Amendments with date in force" tables. Also "Source Law" and "Regulations as filed" tabs **[tab names not re-verified]**. Word downloads are available at `https://www.ontario.ca/laws/docs/<id>_e.doc`, usable for automated change detection.
- **Ontario Regulatory Registry** (https://www.ontariocanada.com/registry/): proposals and consultations before filing.
- **The Ontario Gazette.**
- **Ontario Newsroom / MLITSD news.**
- **CPO training-standard pages**, e.g., "July 2026 changes" to the JHSC standard.
- **WSIB** policy and program updates.
- **IHSA COR news** (https://www.ihsa.ca/cor-news).
- Commercial services (e.g., law-firm bulletins, HRinfodesk, OHS Canada) as a backup.

**Evaluation frequency:**
- COR Element 13 requires compliance evaluation "at regularly planned intervals" with retained records; Element 14 requires the management review input "evaluations of compliance" **at least annually**.
- ISO 45001 9.1.2 requires a defined frequency.
- **Recommendation:** a full evaluation at least annually and before each COR internal or maintenance audit; event-driven re-evaluation on new law, MOC or an incident; and monthly or quarterly register-change review.

---

## 3. Ontario incident reporting (OHSA Part VII + O. Reg. 420/21 + WSIA)

| Trigger | Who | To whom | When |
|---|---|---|---|
| **Death or critical injury from any cause** (s.51(1)) | Constructor (if any) and employer | Inspector (MLITSD), **JHSC, HSR and trade union** | **Immediately** by phone or other direct means |
| Same, written report | Employer | **Director**, JHSC/HSR, union | **Within 48 hours** |
| **Disabled from usual work or requires medical attention** due to an accident, explosion, fire or **workplace violence**, with no death or critical injury (s.52(1)) | Employer | JHSC/HSR and union; **Director only if an inspector requires it** | **Within 4 days** (written) |
| **Occupational illness** reported by or for a current or former worker, or a WSIB claim filed (s.52(2)–(3)) | Employer | **Director**, JHSC/HSR, union | **Within 4 days** of being advised |
| **s.53 project, mine or other prescribed incidents, even with no injury** | Constructor (project); employer (mine, diving, X-ray) | JHSC/HSR and union; Director (unless an s.51/52 report was already made) | **Within 2 days** (written) |

**s.53 prescribed construction incidents** (O. Reg. 420/21 s.4(3)):
- a fall of **≥3 m**;
- a fall arrested by a fall-arrest system (other than fall restricting);
- unconsciousness;
- contact with energized electrical equipment;
- equipment contact with a conductor over **750 V**;
- structural failure of engineered falsework, a principal structural member, scaffold supports, earth- or water-retaining structures, or an engineer-certified excavation wall;
- crane overturning or structural failure;
- loss of control of a crane or load, incl. rigging failure.

The regulation also lists diving, mining and X-ray incidents.

**Engineer's opinion** (s.53.1 / O. Reg. 420/21 s.5): required within **14 days** for structural, crane or excavation failures (O. Reg. 213/91) and for engineered structure failures under O. Reg. 67/93 and Reg. 859.

**Critical injury definition** (O. Reg. 420/21 s.1; Reg. 834 was revoked 1 Jul 2021). An injury of a serious nature that:
- places life in jeopardy;
- produces unconsciousness;
- results in substantial loss of blood;
- involves a fracture of a leg or arm (not a finger or toe);
- involves amputation of a leg, arm, hand or foot (not a finger or toe);
- consists of burns to a major portion of the body; or
- causes loss of sight in an eye.

"Medical attention" means treatment by a physician or an RN with an extended certificate (nurse practitioner).

**Report contents** (s.3):
- employer name, address and business type; worker name; nature of the injury or illness;
- for s.51: constructor, worker address, circumstances and equipment involved, time, date and place, and the attending practitioner or facility;
- witnesses;
- **steps taken to prevent recurrence**.

s.53 notices: employer, constructor, time, date, place, circumstances, and prevention steps.

**Scene preservation** (s.51(2)): after a death or critical injury, no one may disturb wreckage or the scene until an inspector permits. Exceptions: saving life or relieving suffering, maintaining essential utilities or transit, preventing unnecessary property damage. JHSC worker members may inspect the scene (s.9(31)).

**Electronic filing and records:**
- The Director notice can be submitted through the Ontario government web form. JHSC, HSR and union copies may be electronic (s.7).
- **Keep copies ≥3 years** (s.6).
- **Exception:** s.3 doesn't apply to motor-vehicle collisions on public roads, unless the worker was working at a project or was not travelling in the vehicle (s.2(2)).

**WSIB Form 7 (Employer's Report of Injury/Disease):**
- **Deadline:** WSIB must **receive** it **within 3 business days** after the employer learns of the reporting obligation. This applies to accidents on or after 29 Sep 2023; older guides say 7.
- **Triggers:** the worker needs **health care** beyond first aid, is **absent** beyond the day of injury, earns less than regular pay, or needs modified work at less than regular pay or **at regular pay for more than 7 calendar days**.
- **Late penalties:** $250 after 3 business days; $1,000 after 30 calendar days.
- Report even if work-relatedness is doubtful; submit incomplete forms with an explanation.
- First-aid-only cases: no Form 7, but record them under Reg. 1101 **[prior knowledge]**. The worker gets a copy of the Form 7 **[prior knowledge]**.

**Spec implications:** a rule engine (incident type × sector regulation → notifications, deadlines and recipients); countdown timers (immediate / 48 h / 2 d / 4 d / 3 business days / 14 d); auto-generated JHSC, HSR and union copies; scene-hold flag; 3-year retention lock.

Sources: OHSA ss.51–53.1 (https://www.ontario.ca/laws/statute/90o01) ; O. Reg. 420/21 (https://www.ontario.ca/laws/regulation/210420) ; https://www.wsib.ca/en/businesses/claims/report-injury-or-illness ; https://www.wsib.ca/en/employers-report-injury-disease-form-7-reference-guide-businesses

---

## 4. Workplace inspections

**JHSC and HSR inspections**
- JHSC designated worker member (s.9(23)–(30)): monthly, or annually covering part of the workplace each month per a committee schedule; preferably a certified member. Rotation is allowed (s.9(25)).
- HSR (s.8(6)–(7)): same frequency rule.
- An inspector can set other intervals (s.55). The employer must provide information and assistance.
- Hazards found go to the committee, which considers them within a reasonable time. Written recommendations get a **21-day** employer response.

**COR Element 9** additionally requires:
- a documented inspection program (frequencies, responsible persons, worker participation, what to inspect, forms);
- **pre-use inspections**;
- timely correction; communication to senior management and workplace parties.

The Handbook's sample procedure shows weekly site and monthly premises inspections. Those are examples, not mandates.

**Equipment and other legislated inspections** (examples verified in regulation text):

| Item | Requirement | Reg. |
|---|---|---|
| Travel restraint, fall restricting and fall arrest systems | Competent worker inspects **before each use** | 213/91 s.26.x |
| Fire extinguishers (construction) | **Monthly**, tag dated | 213/91 s.55 |
| Powered equipment >10 hp | Before first use at the project, then **annually** or per manufacturer | 213/91 s.94 |
| Crane structural elements and rigging | **Before each use** | 213/91 |
| Crane/hoist cables | **Weekly**, recorded in the **crane log** | 213/91 s.170 |
| Tower cranes | Per manufacturer, with minimum schedules | 213/91 s.161.1 |
| Hoist machinery | **Daily**, with a log book | 213/91 s.292 |
| SCBA | Monthly or per manufacturer | 213/91 s.266(12) |
| AED (projects with ≥20 workers) | **Quarterly**, with a record | 213/91 s.27.1 |
| Washroom/toilet servicing | Records (6 months, or the project duration if shorter) plus the 2 most recent cleanings posted | 213/91 s.29(12); O. Reg. 480/24 |
| Lifting devices (industrial) | Examined by a competent person before first use and **at least annually**, signed record | Reg. 851 s.51 |
| Confined space | Inspection and testing records; retention per §2.2 | O. Reg. 632/05 |
| First aid box | **Quarterly**, inspection card | Reg. 1101 |
| Ladders and scaffolds | Inspection before use and maintenance per 213/91 / 851 and manufacturer | **[Specific clauses not re-verified]** |
| PPE | Per manufacturer and legislation (COR 6.8 LQ) | — |

**Records to keep:**
- inspection reports, findings and hazard ratings, corrective actions with owner and due date, closure verification;
- JHSC minutes (s.9(22));
- equipment logs (crane log, hoist log book, AED record, lifting-device record);
- COR needs 3 consecutive samples of each record type.

Sources: OHSA s.8, s.9, s.55 ; O. Reg. 213/91 (https://www.ontario.ca/laws/regulation/910213) ; Reg. 851 (https://www.ontario.ca/laws/regulation/900851) ; COR Audit Tool Element 9

---

## 5. Training and competency

| Requirement | Who | Timing / validity | Record |
|---|---|---|---|
| Worker awareness (O. Reg. 297/13 s.1) | All workers | As soon as practicable (prior proof accepted if the employer verifies it) | Employer record; proof to the worker on request (incl. ≤6 months after leaving) |
| Supervisor awareness (s.2) | Supervisors | **Within 1 week** of starting as a supervisor | Same |
| Working at Heights (ss.6–10) | Construction workers using travel restraint, fall restricting, fall arrest, nets, work belt or safety belt | Before use; CPO-approved program and provider; **valid 3 years**, then a **refresher** (both modules must have been completed) | Name, provider, date, program; the CPO proof counts as a record. Verify through the MLITSD certification management system with the worker's consent |
| Equipment-specific fall protection training (213/91 s.26.2) | Same workers | In addition to WAH | Written training record **[record detail not re-verified]** |
| JHSC certification (OHSA s.9(12), s.7.6) | ≥1 management + ≥1 worker member | Part One + Part Two (incl. workplace-specific hazard training); **Refresher within 3 years** of certification and every 3 years after. Under the **July 2026 CPO changes**, an expired certification is recovered through the Refresher (no need to retake Parts One and Two); the one-time exemption is removed; hybrid delivery allowed | CPO certification record |
| WHMIS (Reg. 860; OHSA s.42) | Workers exposed or likely exposed | Before exposure; **review training and worker familiarity at least annually** with the JHSC/HSR | Training and review records |
| First aid (Reg. 1101) | ≥1 certified first aider per shift (Basic if ≤5 workers per shift; Intermediate if ≥6) | 3-year validity; CSA Z1210:24 alignment from 22 Jun 2026 | Certificates on file; list posted at stations |
| Violence and harassment (s.32.0.5, s.32.0.8) | All workers | On hire and when programs change; programs reviewed annually | Instruction records |
| Naloxone (s.25.2) | Kit custodian | Before taking charge of the kit | Training record |
| Confined space (O. Reg. 632/05 ss.8–9) | Entrants, attendants, rescuers, assessors | Before work; review on change | Records (who gave, who got, nature, date) |
| Noise and HPD (381/15) | Workers using HPDs | Before use (fit, care, use) | **[Record not re-verified]** |
| CPR/AED (213/91 s.27.1) | Present at all times on projects with ≥20 workers | — | — |
| Equipment operators | Cranes (Skilled Trades Ontario certification), forklifts, elevating work platforms, etc. per 213/91 / 851 | Per regulation and standard | **[Not re-verified]** |

**Competence definitions:**
- **Competent person** (OHSA s.1): knowledge, training and experience to organize the work; familiar with the Act and regulations; knows the hazards. Supervisors must be competent persons (s.25(2)(c)).
- **Competent worker** (213/91 s.1): qualified by knowledge, training and experience; familiar with the Act and regulations; knows the dangers **[definition text not re-read]**.
- **COR "Competency":** hazard knowledge; understanding of controls; training; aptitude.

**Retention:**
- The OHSA sets no general retention period for training records.
- COR needs the most recent 12 months plus proof of currency for every worker.
- **Recommendation:** keep for the duration of employment plus at least 3 years (6 months minimum for providing proof to departed workers). Keep confined-space and other regulation-specific periods as listed above.

Sources: O. Reg. 297/13 (https://www.ontario.ca/laws/regulation/130297) ; https://www.ontario.ca/page/training-working-heights ; https://www.ontario.ca/page/program-standard-joint-health-and-safety-committee-training ; https://www.ontario.ca/page/training-joint-health-and-safety-committee-members ; https://www.wsib.ca/en/firstaid ; https://www.wsib.ca/en/news-release/wsib-launches-modernized-first-aid-program-enhance-workplace-safety-across-ontario

---

## 6. COR evidence checklist per element (what the software should hold)

**General rules (all elements):**
- a signed, dated policy statement per element, with annual review;
- a written procedure covering every lettered item;
- **≥3 consecutive record samples from the last 12 months**;
- document control metadata (owner, approver, version, revision history, review date, obsolete flag);
- tagging of each artifact to an audit question number;
- interview and observation workpapers;
- auditor notes; CAP register.

1. **Policy and document control.**
   - OHS policy (signed by the CEO; reviewed and posted annually; posting photo or electronic posting proof);
   - acknowledgement and communication records;
   - document control procedure; master document list; external document register; records retention schedule; privacy controls.
2. **Hazard assessment.**
   - Formal (organization-wide) hazard and risk assessment;
   - site-specific assessments;
   - **field-level hazard assessments (FLHA)**;
   - risk matrix (pre- and post-control);
   - **critical task inventory**;
   - assessor competency records; worker participation evidence (sign-offs);
   - review log (annual, post-incident, phase change);
   - violence risk assessment (s.32.0.3);
   - designated substance lists.
3. **Controls.**
   - Safe work practices (SWP) and safe job procedures (SJP) mapped to the hazard assessment;
   - approval workflow (senior management);
   - hierarchy-of-controls rationale;
   - communication and acknowledgement records; point-of-use availability (mobile access);
   - worker review participation;
   - compliance observations.
4. **Contractors.**
   - Prequalification criteria and questionnaires (WSIB clearance, COR or ISO status, insurance, safety stats, program review);
   - approved contractor list;
   - contractor hazard assessments;
   - site orientations; monitoring and inspection of contractors; post-job evaluations;
   - multi-employer coordination records (constructor role, Notice of Project **[213/91 Notice of Project not re-verified]**);
   - change communications.
5. **Company rules.**
   - Rulebook (general and site-specific);
   - posting or issue records with signed acknowledgement;
   - **progressive discipline procedure and records**, showing consistent enforcement (including management).
6. **PPE.**
   - PPE matrix by task;
   - selection criteria (CSA standards);
   - fit testing (respirators), care and use rules;
   - issue logs;
   - **PPE inspection records (LQ)**;
   - observations.
7. **Preventive maintenance.**
   - Equipment inventory (owned, leased, rented);
   - PM schedules per manufacturer and law;
   - work orders with corrective actions;
   - maintainer qualifications;
   - **lockout and tag-out-of-service records**; overdue-PM removal evidence.
8. **Training and communication.**
   - Competency matrix by role;
   - **training needs analysis**;
   - training plans;
   - orientation records (new, young, returning, role change);
   - legislated training records (awareness, WAH, JHSC, WHMIS and annual review, first aid, confined space, violence and harassment) **(LQ)**;
   - trainer qualifications; evaluation of learning (tests);
   - annual all-employee OHS meeting (agenda, attendance, minutes, two-way input);
   - toolbox talk schedule and attendance;
   - internal and external OHS communications log;
   - JHSC/HSR records (membership, certification, minutes, recommendations and 21-day responses, posted names).
9. **Inspections.**
   - Inspection schedule (frequency, responsible person);
   - checklists by area;
   - completed workplace inspections (**LQ: frequency met, assigned personnel**);
   - JHSC monthly inspections;
   - **pre-use inspections (LQ)** for vehicles, equipment, fall protection;
   - regulatory equipment logs (crane, hoist, lifting device, AED, extinguisher);
   - deficiency tracker with closure; distribution to senior management and workers.
10. **Investigations.**
    - Incident and near-miss reports;
    - investigation reports (root cause, CAPA);
    - investigator training;
    - **MLITSD s.51/52/53 notices** and JHSC/HSR/union copies (3-year retention);
    - WSIB Form 7s;
    - CAPA effectiveness checks;
    - communication of lessons learned;
    - harassment complaint investigation files (with confidentiality controls; written results to the parties).
11. **Emergency.**
    - Emergency response plans per identified emergency;
    - roles and contact lists;
    - resource lists;
    - **drill records and debriefs**; annual ERP review;
    - first aid station inspections (quarterly cards) and first aider roster per shift **(LQ)**;
    - injured-worker transport plan **(LQ)**;
    - extinguisher locations and monthly inspections **(LQ)**;
    - alarm and communication system **(LQ)**;
    - AED and naloxone kit records;
    - communication to visitors and contractors.
12. **Statistics.**
    - KPI definitions (leading: inspections, training, toolbox talks, observations; lagging: TRIF, LTIF, WSIB claims, first aid cases);
    - periodic summaries; year-over-year comparison; trend analysis;
    - **first aid log analysis**;
    - communication of results;
    - WSIB claim cost and experience data.
13. **Legislation.**
    - **Legal register** (OHSA, regulations, WSIA/Reg. 1101, ESA touchpoints, standards such as CSA, manufacturer requirements) with applicability by site and activity;
    - update log;
    - **compliance evaluation records**;
    - posting checklist per workplace **(LQ)**: OHSA plus "Health & Safety at Work – Prevention Starts Here" poster **[poster title from prior knowledge]**, OHS policy, violence and harassment policies, JHSC names, WSIB Form 82, ESA poster, MLITSD orders, first aider list, washroom cleaning records;
    - copies of legislation available at each workplace **(LQ)**.
14. **Management review and MOC.**
    - Annual management review minutes covering all 12 inputs and 7 outputs;
    - measurable objectives;
    - action plan with resources;
    - policy updates; communication to all employees;
    - MOC register (trigger, hazard assessment, controls, training);
    - **internal audit program and reports** (COR internal and maintenance audits; ISO 9.2);
    - CAP register tied to audit findings and IHSA reports;
    - certification calendar (anniversary date, LOGS, external audit, auditor and senior management representative training records).

---

## Flags / not verified
- **Per-element pass mark is 65%, not 50%.** Confirmed in the May 2025 Program Guideline.
- **No newer COR standard than COR 2020 was found.** IHSA says it is discussing changes to the ISO equivalency criteria with MLITSD.
- **"COR 2020 is aligned to ISO 45001":** no official IHSA source found. It is officially CPO-accredited alongside ISO 45001 under SOSE.
- **No Ontario small-employer COR variant was found.**
- **No "Health & Safety Leadership" course was found among mandatory COR training.**
- **Ottawa's current tender requirement** comes from 2020 coverage and needs checking.
- **O. Reg. 480/24 in-force date:** the OHSA amendment table says s.23.1/25.3 took effect 1 Jul 2025; one secondary source says 1 Jan 2026.
- **Not re-read in the regulation text:** Reg. 1101 section details (kit contents by headcount, treatment records); O. Reg. 67/93 annual review; ladder and scaffold clauses; 213/91 s.26.2 record details; naloxone in-force date; the content of the 2023 Working for Workers Act.
- **Pending regulations:** any regulation under OHSA s.70(2) paras 57–59 (procurement equivalency, AMPs) or the s.22.0.1 AED reimbursement was not located.
- **ontario.ca returned 403 to automated fetch.** Pages were retrieved by direct download. e-Laws text came from official Word exports with these consolidation dates: OHSA from 27 Nov 2025; O. Reg. 213/91 from 20 Apr 2026; Reg. 833 from 1 Jul 2026; ESA from 1 Jan 2026.


---

# OH&S software competitive research (ISO 45001 + Ontario COR), for a document/audit-centric compliance app

Research date: 2026-12-11. Sources are listed by section. **Confidence key:** [V] means I confirmed it on a vendor page, help doc, regulator document or review site this session. [K] means it comes from my background knowledge of the product and I did not re-check it this session; treat it as likely but unconfirmed. Most AI capability claims are vendor marketing and have not been independently tested.

---

## 0. Findings that change the spec

1. **Conformio does not cover ISO 45001.** Advisera's Conformio page says it currently supports **ISO 27001 only**; other standards "will be added in the near future." [V] For ISO 45001 Advisera sells a separate document toolkit: 56 templates in the Premium tier, about US$997. [V] So the "step-by-step ISO 45001 implementation" niche is not served by Conformio today. It is open for us.
   - Conformio pricing, for reference: Starter (3 users) $1,399/yr; Professional (5 users) $2,399/yr; Advanced (unlimited users) $2,699/yr. [V]
   - Conformio features: document wizards, a step-by-step project plan, 40+ templates, internal audit, management review, automated reminders. CAPA is only a form, not a module. [V]
   - https://advisera.com/conformio/ · https://advisera.com/toolkits/iso-45001-options/
2. **Ontario COR 2020 has a concrete structure we can ship as a built-in standard.** I extracted the IHSA COR® 2020 Audit Tool, v2.0, Oct 2022. [V]
   - **14 elements, 554 points in total:**

     | # | Element | Points |
     |---|---|---|
     | 1 | Health & Safety Policy and Document & Record Control | 37 |
     | 2 | Hazard Assessment, Analysis & Control | 52 |
     | 3 | Controls | 39 |
     | 4 | Procurement & Contractor Management | 26 |
     | 5 | Company Rules | 18 |
     | 6 | PPE | 32 |
     | 7 | Preventative Maintenance | 29 |
     | 8 | Training & Communication | 66 |
     | 9 | Workplace Inspections | 37 |
     | 10 | Investigations & Reporting | 39 |
     | 11 | Emergency Preparedness | 55 |
     | 12 | Statistics & Records | 25 |
     | 13 | Legislation & Other Requirements | 23 |
     | 14 | Management Review & Management of Change | 76 |

   - **Each question has** points possible, a "Legislated" flag (legislated questions are marked "LQ"; failing one shows "Failed LQ(s)"), and a **verification technique**: Documentation, Interview, Observation, or combinations such as "Documentation and Interview".
   - Scores are entered per scoring cell as 0 or 1. Totals roll up per element and overall as percentages.
   - **The pass threshold is not in the tool and I could not verify it.** The commonly cited rule is 80% overall, at least 50% per element, and all LQs passed. Confirm it in the IHSA COR 2020 Program Guideline.
   - **Audit cycle:** certification lasts 3 years. An internal maintenance audit must be passed in years 2 and 3 to receive a Letter of Good Standing. Recertification happens in year 4. **All audits are submitted through AuditSoft.** COR 2020 is recognized for Ontario's SOSE program and ties into WSIB Health & Safety Excellence. [V]
   - COR 2020 added contractor management, change management and procurement, document control and record control. [V]
   - https://www.ihsa.ca/pdfs/cor/2020/cor-2020-audit-tool.pdf · https://www.ihsa.ca/COR/COR-FAQs.aspx · https://www.ihsa.ca/cor/internal-external-audit
3. **ISO 45001 is being revised.**
   - The DIS was released in June 2026; the ballot ran 16 June to 8 September 2026.
   - Publication is expected in mid or late 2027, probably with a 3-year transition.
   - Changes include a new clause 6.3 on planning of changes, clause 10.3 merged into 10.1, and more emphasis on psychosocial risk and well-being.
   - ISO 45001:2018 with Amendment 1:2024 (climate change) still applies until then. [V]
   - **Implication:** the standards/clauses model must support **versioned standards with clause crosswalks**. That is a selling point: "auto-migrate your evidence map from 45001:2018 to 45001:2027."
   - https://www.dnv.com/news/2026/draft-version-of-iso-45001-released/ · https://advisera.com/articles/iso-45001-2018-vs-iso-dis-45001-2026-main-differences/ · https://www.lrqa.com/en/latest-news/iso-45001-revision-update-dis-ballot-opening-soon/
4. **The COR-focused Canadian vendors are moving to AI "audit package" assembly.** SALUS's "Rosie" is the most advanced example (section 1.3). This is the most direct competitive threat to a document/audit-centric app in Ontario.

---

## 1. Competitor profiles

### 1.1 Enterprise EHS

**Intelex (Toronto)**
- **Breadth:** very broad EHSQ suite: incidents, audits, inspections, document control, training, MOC, legal and regulatory content, ACTS environmental management, permits. [K]
- **Regulatory content:** Regulatory Content Gateways combine **Enhesa and RegScan** regulatory content with Intelex. The Enhesa integration dates from 2013; its current terms are unverified. [V]
- **AI, 2025–26 [V]:**
  - *Input AI "Enhance"*: real-time writing feedback on incident descriptions. In Q1 2026 it was extended to audit findings, observations, hazard IDs and action items.
  - *Input AI Auto-Populate*: describe an event by voice or text and the AI fills form fields and flags missing data.
  - *Input AI Lens*: upload a photo; it identifies conditions, flags risk and pre-fills an observation.
  - *Input AI Paper Sync* (Q2 2026): photograph a hand-completed paper checklist and the AI maps the answers to the digital audit or inspection form, with human review.
  - *Input AI for Permits*: reads an uploaded permit, extracts conditions with page citations and generates a compliance plan with tasks.
  - *SIF/pSIF classification* and a "Safety Classification Learning" model.
  - Enhanced 5-Why diagram.
  - *Site View*: per-site compliance status, ISO certifications, audit history and findings.
- **Complaints:**
  - Clunky UI and steep learning curve; poor navigation.
  - Heavy dependence on admins for simple changes.
  - Expensive for SMBs.
  - G2 rating about 4.1; Capterra 4.2.
- **Sources:**
  - https://blog.intelex.com/q2-2026-product-launch-notes/
  - https://blog.intelex.com/q1-2026-product-release-notes/
  - https://blog.intelex.com/2025/10/07/q3-updates-ai-sif-classification-and-more/
  - https://intelex.com/products/applications/regulatory-content-gateways
  - https://www.g2.com/products/intelex-ehsq/reviews
  - https://www.capterra.com/p/80803/EHS-Management-Software/reviews

**Cority (Toronto)**
- **Breadth:** CorityOne covers safety, occupational health (medical surveillance — a key differentiator), industrial hygiene, environmental, quality, ESG. [K]
- **AI [V]:**
  - *Cortex AI* (Dec 2025): a suite of agents plus a central "AI Control Center" for orchestration and monitoring. It reads documents, e.g. extracting fields from invoices.
  - Gemini-based operational-risk agents built with Google Cloud.
  - Protex AI computer vision.
  - AI ergonomic motion capture.
  - Enhesa partnership for regulatory content.
- **Complaints [V]:**
  - Complex and unintuitive, with a dated UI.
  - "Buying consulting hours is practically required."
  - G2 lists about 6 months to implement; rating 3.9/5.
- **Sources:**
  - https://www.cority.com/news-media/cority-launches-cortex-ai-to-deliver-trusted-artificial-intelligence-in-ehs/
  - https://www.cority.com/news-media/cority-collaborates-with-google-to-advance-ai-in-ehs-and-sustainability/
  - https://www.capterra.com/p/102848/EHS-Management-Software/reviews/?page=2
  - https://www.g2.com/products/cority

**VelocityEHS (Accelerate platform)**
- **Breadth:** strong SDS/chemical management, ergonomics, JSA/Operational Risk, audits with Enhesa content. [V]/[K]
- **AI [V]:**
  - *VelocityAI* (Aug 2025) and the *Vēlo* assistant (Sept 2025).
  - *AI Hazard Analyzer* and *AI Control Recommendations* in JSA workflows (Oct 2025). They score the quality of job-step descriptions, suggest improvements, identify hazards and recommend controls. Multilingual, with a human in the loop.
  - *AI PSIF Insights* (July 2025).
- **Complaints [V]:**
  - Confusing interface and navigation (13 G2 mentions each).
  - Complex initial setup.
  - Some users find pricing prohibitive.
- **Sources:**
  - https://www.ehs.com/press-releases/velocityehs-launches-ai-breakthrough-to-help-workers-spot-hazards-sooner-and-strengthen-job-safety-analysis/
  - https://www.globenewswire.com/news-release/2025/08/21/3137112/0/en/velocityehs-introduces-velocityai.html
  - https://www.ehs.com/press_releases/velocityehs-and-enhesa-announce-strategic-partnership-to-streamline-regulatory-compliance/
  - https://www.g2.com/compare/velocityehs-ehs-software-to-outpace-risk

**Benchmark Gensuite**
- **Breadth:** very modular, with 75+ apps. The **Compliance Calendar** handles recurring obligations, owners and status, and syncs with Outlook. [V]
- **AI [V]:**
  - *Genny AI*: "75+ domain-specific AI solutions and agents," enabled in every subscriber instance and built on Amazon Bedrock.
  - *Permit AI Agent*: upload a permit; it extracts requirements, drafts a compliance plan and maps obligations into the Compliance Calendar.
- **Complaints [V]:**
  - Dated UI that is inconsistent between modules.
  - Capterra ease-of-use score is 3.9.
- **Sources:**
  - https://benchmarkgensuite.com/genny-ai/
  - https://benchmarkgensuite.com/app/compliance-calendar/
  - https://benchmarkgensuite.com/market-insights/launching-the-first-ai-agent-for-ehs/
  - https://capterra.com/p/150242/Gensuite/reviews/

**Sphera**
- **Strength:** process safety and operational risk: PHA, bowtie, MOC, chemical management. [K]
- **AI [V]:** Sphera AI (Dec 2025): Dynamic Risk Management, which connects risk signals across process safety, operations, maintenance and incidents; chemical-reporting and MRO data-governance agents; conversational supply-chain risk.
- **Fit:** overkill for a COR/ISO 45001 SMB.
- **Sources:**
  - https://sphera.com/company/news/sphera-ai-supercharges-data-to-address-sustainability-and-operational-resilience-challenges/
  - https://itbrief.co.uk/story/sphera-launches-ai-tools-after-survey-flags-safety-delays

**Enablon (Wolters Kluwer)**
- **Strength:** enterprise EHS and ESG; named a Verdantix 2025 Leader. Enhesa is a content partner. [V]
- **AI:** I found **no concrete EHS generative-AI feature list**; marketing is survey- and vision-heavy. Flagged as unverified.
- **Sources:**
  - https://www.wolterskluwer.com/en/expert-insights/verdantix-green-quadrant-ehs-software-2025
  - https://www.wolterskluwer.com/en/solutions/enablon/partners/enhesa

**EcoOnline** (also owns the former Alcumus eCompliance and Field iD — Canadian heritage — and Mango)
- **Breadth:** risk assessments with task libraries, pre- and post-control ratings, scheduled reassessment and a risk matrix; audits and inspections; incidents; permits; chemicals; training. [V]
- **AI [V]:** "EcoOne" connected-intelligence platform (2026) with "Ask my data anything."
- **ISO 45001 page:** generic; **no clause mapping, gap analysis, management review or legal register is described.** [V]
- **Field iD:** offline inspections; markets "OSHA, ISO & COR compliance." [V]
- **Complaints:** limited customization and reporting (G2). [V]
- **Sources:**
  - https://ecoonline.com/health-and-safety/iso-45001-software
  - https://insights.ecoonline.com/nam/product-brochure/ecoonline-ehs-health-and-safety-software/modules
  - https://www.ishn.com/articles/115435-ecoonline-ecoone-for-connected-intelligence-real-time-visibility-across-safety-sustainability-operations
  - https://www.ecoonline.com/news/ecoonline-acquires-alcumus-environmental-health-and-safety-software-business
  - https://www.ecoonline.com/en-ca/ehs-software/safety-management-software/field-id/

**Ideagen (EHS, Q-Pulse, Mango)**
- **Breadth [V]:**
  - Compliance monitoring tracks ISO 45001 and regulatory change.
  - Document management with versioning, audit trail, role- and folder-level access, and overdue alerts.
  - Q-Pulse has a legal-requirements module that "breaks down relevant legislation."
  - Verdantix 2025 Leader, scoring high on AI and document management.
- **AI [V]:** marketing says AI agents investigate incidents, map regulatory changes to operations and generate compliance reports. No detailed documentation found.
- **Complaints [V]:** a Capterra reviewer reports **no visibility of revision history** (who changed what, and when).
- **Note:** Mango is now listed under EcoOnline.
- **Sources:**
  - https://ideagen.com/solutions/ehs
  - https://www.ideagen.com/solutions/ehs/environmental-health-and-safety/modules/document-management
  - https://www.ideagen.com/company/news/ideagen-a-leader-in-green-quadrant-ehs-2025
  - https://www.capterra.co.uk/software/150019/Ideagen-EHS
  - https://www.ecoonline.com/en-us/ehs-software/mango/

**Quentic**
- **Legal register is best in class among mid-enterprise vendors [V]:**
  - Central register by site and topic, with ownership assignment.
  - Links legal standards to obligations.
  - Connects to external legal databases.
  - "Notify responsible persons of legal changes at the press of a button."
  - Turns changes into an implementation plan with tasks.
- Also has equipment and inspection-cycle registers, and its Health & Safety module is "ISO 45001 verified." [V]
- **Sources:**
  - https://www.quentic.com/software/legal-compliance/legal-register/
  - https://quentic.com/software/health-safety

**SAI360 / ProcessMAP**
- Audit planning, scheduling and templates per G2. [V]
- **No 2025 AI or ISO 45001 specifics found; unverified.**
- https://www.g2.com/products/sai360/features · https://sourceforge.net/software/product/ProcessMAP

**IsoMetrix**
- Separate **Bowtie** and **Management of Change** modules, plus permit to work and audit; ISO 45001 coverage; aimed at mining. [V] I found no module-level documentation.
- https://www.isometrix.com/solutions/ehs-management-software/

**Pro-Sapien**
- Built natively on Microsoft 365/SharePoint, with Teams and Power BI integration (presence, chat with form owners).
- Directory pricing: from about US$37.5k/yr, aimed at enterprises with 1,000+ employees. [V]
- https://appsource.microsoft.com/et-ee/product/saas/pro-sapien.ehs-software-office-365 · https://www.verdantix.com/expertise/reports/pro-sapien-improves-ehs-collaboration-for-firms-already-invested-in-or-seeking-to-roll-out-microsoft-365

### 1.2 Mid-market and SMB

**SafetyCulture (iAuditor; pricing now shown on mitti.com)**
- **Pricing [V]:**
  - Free: up to 10 users and 5 active templates.
  - **Premium: $24/seat/month billed annually, $29 billed monthly.** Includes SSO and integrations.
  - Enterprise: custom, with SCIM and a sandbox.
  - Location-based pricing (per site, unlimited users) is available.
  - **AI credits per seat:** 300 (Free), 500 (Premium), 800 (Enterprise).
- **AI [V]:**
  - Build templates from a text prompt, an SOP or a PDF.
  - AI inspection-report summaries (OpenAI; customer data not used for training).
  - AI Assistant (early access).
  - AI issue creation.
  - Agents that chase overdue actions, with human sign-off.
- **Other features [K]:** strong mobile/offline inspections with scoring, logic, photos, annotations, scheduling, Issues & Actions, Heads Up (video comms), Training (an add-on), assets, a sensors add-on.
- **Weaknesses [V]:**
  - Per-seat cost is the #1 complaint.
  - Limited report and dashboard customization (28 G2 mentions).
  - **Document management rated 3.6/5** on Capterra; no multi-document management.
  - Not a management-system tool: no legal register, management review or clause mapping.
- **Sources:**
  - https://mitti.com/pricing
  - https://help.safetyculture.com/003943
  - https://safetyculture.com/company-news/safetyculture-next-2025-recap
  - https://g2.com/products/safetyculturehq/reviews
  - https://capterra.com/p/141080/iAuditor/reviews/

**HSI Donesafe**
- Modular, configurable; supports ISO 45001; risk, incidents, injury management, chemicals, ESG. [V]
- Ratings: Software Advice 4.8 (96 reviews). Pricing on request. [V]
- **Cons [V]:** customizing reports is hard; tricky to navigate at first; occasional bugs. Some reviews were incentivized.
- HSI also has an Enhesa partnership. [V]
- **Sources:**
  - https://capterra.com/p/141558/DoneSafe/
  - https://toolradar.com/tools/donesafe
  - https://hsi.com/news/enhesa-partnership-expanding-regulatory-compliance

**Vector EHS (Vector Solutions)**
- **AI [V]:**
  - AI **Incident Assistant** (Sept 2025; free for commercial customers).
  - **AI Safety Training Recommendations**: when an incident is submitted, it auto-recommends corrective training from the Vector LMS (Jan 2026). A strong idea.
  - "EHS Prevent."
- G2 rating 4.4 (18 reviews).
- **Sources:**
  - https://www.vectorsolutions.com/resources/newsroom/vector-solutions-launches-ai-powered-incident-assistant-to-capture-clearer-more-accurate-data-in-vector-ehs-platform/
  - https://itbrief.com.au/story/vector-solutions-unveils-ai-tool-tying-safety-incidents-to-training

**Qualio** (QMS, but the document-control benchmark) [V]
- Two-step "read & e-sign" training, or three steps with a quiz.
- Retraining is triggered on a revision's effective date.
- Periodic-review report shows reviews due up to 180 days ahead.
- Training completion dashboards per document.
- **Complaint:** document editing and version control can be awkward.
- **Sources:**
  - https://docs.qualio.com/en/articles/6596585-training-overview
  - https://docs.qualio.com/en/articles/11131-periodic-review-overview
  - https://qualio.com/product/document-management-software

**Effivity** (formerly MyEasyISO)
- ISO 9001/14001/45001 IMS: documents, CAPA, risk scoring, inspections, incidents, permits, training. [V]
- Listed pricing: Starter about $187/month, Growth about $243/month. Sources conflict; verify with the vendor.
- https://www.getapp.com/all-software/a/effivity/ · https://www.softwareadvice.com/distribution/effivity-profile/

**ISOPro**
- Document control (versioning, archiving), audits, training, reminders. [V]
- **I could not confirm ISO 45001 support or Canadian availability**; Capterra CA lists availability in Australia only.
- https://www.capterra.com/p/145461/ISOPro/

**KPA Flex** (appears to be rebranding to "Novara Flex")
- Incidents, inspections, training/LMS, compliance tracking; US/OSHA focus.
- G2 rating 4.6; praised for support and ease of use versus VelocityEHS. Pricing by quote. [V]
- https://www.g2.com/products/kpa-ehs/pricing · https://g2.com/compare/kpa-flex-vs-velocityehs-accelerate-ehs-esg

**Safety Mojo**
- Incidents, inspections, audits, OSHA recordkeeping, CAPA, documents, offline, QR codes, certificates.
- Thin review base; one complaint about mobile lag and sync on busy sites. [V]
- https://www.capterra.com/p/156936/Safety-Mojo/ · https://www.g2.com/products/safety-mojo/reviews

### 1.3 Canada / COR-focused

**SALUS (with the "Rosie" AI)** — the closest COR-native competitor [V]
- **COR Maintenance Audit board:** live readiness by element, crew and site.
- **Gap alerts:** crews behind on toolbox talks, expired certificates, corrective actions open more than 30 days.
- **Evidence assembly on request:** "ask for any COR element's evidence and Rosie assembles it," mapped to the provincial standard.
- **Audit package builder:** by site, date range or element.
- **Trust Portal:** shares one package with auditors, WCB and insurers, no account needed.
- **Rosie drafts the management review** from a year of field data.
- Builds forms from plain language; "runs your next COR audit / monitors COR continuously."
- Field capture: FLHA/JHA forms, QR-signed toolbox talks, offline mode, certificate tracking and micro-learning, multi-province dashboard.
- **Accuracy claim:** a self-reported 95.01% on its own benchmark; unverified.
- **Ontario/IHSA:** not explicitly referenced on the COR page.
- **Pricing:** custom quote only.
- **Sources:**
  - https://www.salussafety.io/ca/solutions/cor-certification
  - https://www.salussafety.io/ca/rosie/
  - https://www.salussafety.io/us/resources/technical/rosie-ai-methodology
  - https://salussafety.io/pricing

**SiteDocs** [V]
- Mobile forms with signatures, photos and timestamps.
- Real-time form-completion monitoring by site; document distribution to all sites; smart search.
- **Auditor access to the Admin Panel** (where the association allows it).
- **AuditSoft integration:** claims up to 50% less auditing time.
- 3 packages; third-party listing says about $49/user/month (unverified).
- No element mapping found.
- **Sources:**
  - https://www.sitedocs.com/?p=51136
  - https://www.sitedocs.com/?p=60318
  - https://www.itqlick.com/sitedocs/pricing

**Workhub (Calgary; formerly SafetySync)** [V]
- 25+ tools: training courses, policies with acknowledgment tracking, procedures, incidents, inspections, CAPA, certificates.
- Brochure: "run a self audit using popular audit protocols… invite your auditor."
- WorkerID app works offline.
- Price about US$3 / CA$4 per user/month, a strong low-price anchor.
- I found no COR element-level tooling. Some users say it lacks advanced analysis.
- **Sources:**
  - https://images.g2crowd.com/uploads/attachment/file/1625222/General-Brochure-US.pdf
  - https://capterra.com/p/137350/SafetySync/
  - https://www.workhub.com/resources/blog/cor--secor-whats-the-difference

**Others marketing COR (directory-level only) [V]:**
- HCSS Safety: COR rebates vary by province.
- TruStar Connect: "COR readiness… AI-assisted analysis."
- 4SafeCom: COR plus WSIB programs.
- Site App Pro (Comply Pro, NZ): COR/SECOR; about $138/user.
- Procore: COR management page.
- **Sources:**
  - https://www.hcss.com/?p=19617
  - https://www.capterra.ca/software/1102525/TruStar-Connect
  - https://www.capterra.com/p/10050790/4SafeCom/
  - https://www.capterra.com/p/233928/Site-App-Pro/pricing/
  - https://www.procore.com/en-ca/quality-safety/manage-cor
- **Not found or unverified:** "Safety Mobile," "MySafetyPal," "Worksite," and Raken COR features.
- **Name collision:** Bentley also sells a "ComplyPro," an unrelated engineering-hazard product.
- **"Field ID" is EcoOnline's, not Hilti's.** Hilti's product is Fieldwire.

### 1.4 Regulatory content sources for an Ontario legal register [V]

- **CCOHS enviroOSH Legislation Service:** has an Ontario edition with **monthly update reports** on new or amended legislation. Public, Canadian, likely the cheapest licensable feed; current price not verified.
  - https://www.ccohs.ca/products/legislation/legislation.html
- **RegScan (now Enhesa):** Canadian federal and provincial EH&S legal registers plus provincial gazettes.
  - https://www.environmental-expert.com/software/international-full-text-software-529068
- **Enhesa:** 285–290+ jurisdictions. Partners with Intelex, Cority, VelocityEHS, HSI and Enablon. It is enterprise-priced; an Elsmar forum thread notes SMB quotes are "very expensive."
  - https://www.cority.com/?p=20371
  - https://elsmar.com/elsmarqualityforum/goto/post?id=512809
- **Free primary sources [K]:** e-Laws (ontario.ca/laws) and the Ontario Gazette are free and could be monitored for changes to OHSA, O. Reg. 851, 213/91, 297/13, etc. Exact feed or API availability is unverified.
- **WSIB Form 7 [V]:**
  - WSIB runs a **B2B Form 7 eService**: XML submission from an "OIIDMR" (incident-management) application. It requires WSIB credentials and the current schema, and accepts no attachments.
  - Any electronic Form 7 must exactly match WSIB's form and be WSIB-approved.
  - $250 penalties apply for incomplete information, not giving the worker a copy, or using an unapproved form.
  - Deadline is 3 business days per WSPS and the WSIB video; WSIB's reference guide says 7 business days. **Confirm.**
  - https://www.wsib.ca/en/business-business-b2b-form-7-guidelines-and-specifications
  - https://wsib.ca/en/employers-report-injury-disease-form-7-reference-guide-businesses
  - https://www.wsps.ca/roles-and-responsibilities/developing-ohs-policy-and-program/injury-reporting

---

## A. Feature comparison matrix

✓ = clear support · ◐ = partial, basic or add-on · ✗ = absent or not offered · ? = could not determine. Cells not marked [V] in section 1 rest on my background knowledge [K].

| Capability | Intelex | Cority | VelocityEHS | Benchmark | EcoOnline | Ideagen | Quentic | SafetyCulture | Donesafe | SALUS | SiteDocs | Workhub |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ISO 45001 gap analysis / clause monitoring | ◐ | ◐ | ◐ | ◐ | ◐ | ✓ | ◐ | ◐ (templates) | ◐ | ✗ | ✗ | ✗ |
| Internal audit planning, execution, scoring | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (best mobile UX) | ✓ | ◐ | ◐ | ◐ |
| Certification-audit readiness / evidence pack | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ◐ | ✗ | ◐ | ✓ (COR) | ◐ (AuditSoft) | ◐ |
| Document control (versions, approvals, periodic review) | ✓ | ✓ | ◐ | ✓ | ◐ | ✓ (history complaints) | ✓ | ◐ (3.6/5) | ✓ | ◐ | ◐ | ◐ |
| Read & acknowledge | ✓ | ✓ | ◐ | ✓ | ✓ | ✓ | ✓ | ◐ | ✓ | ✓ (QR sign) | ✓ | ✓ |
| CAPA with effectiveness check | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ (actions only) | ✓ | ◐ | ◐ | ◐ |
| Legal register plus update feed | ✓ (Enhesa/RegScan) | ✓ (Enhesa) | ✓ (Enhesa) | ✓ | ◐ | ✓ | ✓ (best) | ✗ | ✓ (Enhesa) | ✗ | ✗ | ✗ |
| Management review | ◐ | ◐ | ✗? | ◐ | ✗? | ✓ | ◐ | ✗ | ◐ | ✓ (AI-drafted) | ✗ | ✗ |
| Training matrix, competency, expiries | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ (add-on) | ✓ | ✓ | ✓ | ✓ (course library) |
| Hazard ID / risk (matrix, JHA, MOC; bowtie rare) | ✓ | ✓ | ✓ (AI JSA) | ✓ | ✓ | ✓ | ✓ | ◐ | ✓ | ✓ (FLHA) | ✓ (FLHA) | ◐ |
| Inspections (mobile, offline, photos, scheduled) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (best) | ✓ | ✓ | ✓ | ✓ |
| Incidents (RCA, OSHA 300) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ✓ | ✓ | ✓ | ✓ |
| WSIB Form 7 | ? | ? | ? | ? | ? | ? | ✗ | ✗ | ? | ◐ ("WCB records") | ? | ? |
| Reminders and escalations | ✓ | ✓ | ✓ | ✓ (calendar) | ✓ | ✓ | ✓ | ✓ (AI chasing) | ✓ | ✓ | ✓ | ✓ |
| Evidence-to-clause map / compliance binder | ◐ | ◐ | ◐ | ◐ | ✗ | ◐ | ◐ | ✗ | ◐ | ✓ (COR elements) | ◐ | ◐ |
| COR element mapping and audit tool | ✗ | ✗ | ✗ | ✗ | ◐ (Field iD claim) | ✗ | ✗ | ◐ (templates) | ✗ | ✓ | ◐ | ◐ |
| KPI dashboards (TRIF, leading indicators) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ✓ | ✓ | ◐ | ◐ |
| GenAI features (2025–26) | ✓✓ | ✓✓ | ✓✓ | ✓✓ | ◐ | ◐ | ◐ (AI legal db) | ✓ | ? | ✓✓ | ? | ? |
| Mobile and offline | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ◐ | ✓ | ✓ | ✓ |
| SSO / HRIS integration | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (Premium+) | ✓ | ? | ? | ◐ |
| Multi-site | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ (Site View is Intelex's) | ✓ | ✓ | ✓ | ✓ (multi-province) | ✓ | ✓ |
| Price signal | $$$$ | $$$$ | $$$ | $$$ | $$$ | $$$ | $$$ | $24–29/seat/mo | quote | quote | ~$49/user? | ~$3–4/user |

Reading the matrix:
- **Nobody offers a true ISO 45001 clause-by-clause evidence map plus readiness score for SMBs.** Enterprise tools can be configured to do it, at consulting cost.
- **Only SALUS has COR element-level readiness**, and it is Western-Canada flavoured with no explicit IHSA/Ontario mention.
- **SafetyCulture wins on mobile inspections but is weak on documents and management-system features.** That is the gap our document/audit-centric app can fill.

---

## B. Table stakes (must have to be considered)

1. **Configurable checklists and forms on mobile, offline:** photos and annotations, signatures, GPS and timestamps, scoring, conditional logic, N/A handling, scheduled recurrence, QR-code launch.
2. **Actions/CAPA from any finding:** owner, due date, priority, overdue escalation, closure evidence (photo), **effectiveness verification** (ISO 45001 clause 10.2).
3. **Document control:**
   - version history with diff/"who changed what" (Ideagen was criticized for lacking it);
   - approval workflow with e-signatures;
   - effective dates; periodic review cycles;
   - controlled distribution and obsolete-version handling;
   - **read & acknowledge** with optional quiz (Qualio's model);
   - retraining triggered on revision.
4. **Training and competency:** matrix by role/site, certificate upload, expiry alerts, toolbox talks with sign-in.
5. **Hazard ID and risk assessment:**
   - configurable 3x3 to 5x5 matrix;
   - pre- and post-control risk;
   - hierarchy of controls (COR Element 3.5 asks for it explicitly);
   - JHA/FLHA;
   - periodic reassessment.
6. **Incidents:** near miss, injury, property and environmental incidents; investigation with 5-Why/fishbone; witness statements; recordability (OSHA 300/300A/301 for US customers).
7. **Audit programme:** audit plan/calendar, auditor assignment, findings classed major/minor/OFI, report generation.
8. **Dashboards:** TRIF/LTIF, open actions, overdue items, inspection completion, training compliance.
9. **Reminders, notifications, escalation chains;** email plus push.
10. **Multi-site hierarchy, role-based permissions, SSO, audit trail, data export/API.**
11. **Basic GenAI by 2026:** form/template generation from text or PDF, report summaries, writing assistance on incident descriptions. SafetyCulture includes AI credits in every plan, including Free.

---

## C. Differentiators worth copying, and complaints to exploit

### C1. Differentiators to copy

| Idea | Who does it | Why it matters for us |
|---|---|---|
| Element-level readiness board plus gap alerts (expired certificates, overdue CAs, missing toolbox talks) | SALUS | Directly maps to COR. Copy it and make it IHSA COR 2020-native: 14 elements, LQ flags, verification technique |
| AI evidence-package assembly per element/site/date, shared through a no-login auditor portal | SALUS (Rosie, Trust Portal); SiteDocs (auditor Admin Panel access) | Our core use case. Beat it with clause *and* COR element views and expiring share links |
| AI-drafted management review from a year of data | SALUS | ISO 45001 9.3 and COR Element 14 (76 pts, the biggest element). We already hold audits, NCs and documents, so we are ideally placed |
| Upload a regulatory document → extract obligations with page citations → generate tasks and calendar | Intelex Input AI for Permits; Benchmark Permit AI Agent | Generalize to *any* uploaded requirement document (legislation, client spec, COR tool, ISO standard) |
| Photo of a paper checklist → digital form | Intelex Paper Sync | Very practical for construction crews and for migrating legacy paper audits |
| Photo → hazard identified → pre-filled observation | Intelex Lens | Cheap to build with vision models |
| Voice or text → auto-populated incident form, with flags for missing fields | Intelex Auto-Populate; Vector Incident Assistant | Table stakes by 2027 |
| AI JHA: score job-step description quality, suggest hazards and controls following the hierarchy | VelocityEHS AI Hazard Analyzer | Supports COR Elements 2 and 3 |
| Incident → auto-recommend corrective training | Vector Solutions | Closes the loop between incidents, competence and the training matrix |
| Compliance calendar of recurring obligations, synced to Outlook | Benchmark Gensuite (users love it) | We already have reminders; add a unified obligations calendar with ICS/Outlook sync |
| Legal register with ownership, change notification and an implementation-plan workflow | Quentic | Pair with a CCOHS/e-Laws feed for Ontario |
| AuditSoft integration / export | SiteDocs | **Critical in Ontario:** IHSA requires AuditSoft submission. An AuditSoft-ready export or answer pre-fill is a strong hook. API availability not verified; contact AuditSoft |
| Site View: per-site certifications, audit history, findings, compliance status | Intelex | A cheap aggregation view |
| SIF/pSIF classification | Intelex, VelocityEHS | A nice-to-have for incident analytics |
| Location-based pricing (unlimited users per site) | SafetyCulture | Counters per-seat complaints. Consider unlimited "field/acknowledge-only" users |

### C2. Complaints to exploit (from reviews)

- **Complexity, admin dependence, long implementation.**
  - Intelex: clunky UI, steep learning curve, admins needed for simple changes.
  - Cority: about 6 months to implement; "consulting hours practically required."
  - VelocityEHS: confusing navigation; complex setup.
  - Benchmark: inconsistent UI between modules.
  - **Pitch:** "Live in a week: ISO 45001 and COR 2020 pre-loaded."
- **Cost.**
  - SafetyCulture per-seat pricing is its #1 complaint.
  - Enterprise suites are too expensive for SMBs; Pro-Sapien starts around $37.5k/yr.
  - Enhesa-style legal content is "very expensive" for SMBs.
  - **Pitch:** flat site pricing or unlimited read-only/acknowledge users; an included Ontario legal register.
- **Weak document management in inspection-first tools.** SafetyCulture document management is rated 3.6/5, with no multi-document management and QR sharing that needs a login. **Pitch:** we are document-first.
- **Missing revision transparency.** Ideagen reviewers complain about no visible revision history. **Pitch:** redline diff between versions plus "what changed" AI summary on every revision.
- **Rigid reporting and dashboards.** Raised for SafetyCulture (28 G2 mentions), Donesafe and EcoOnline. **Pitch:** natural-language report builder ("ask your data") plus exportable auditor-ready PDFs.
- **Mobile sync lag on busy sites** (Safety Mobile/Mojo review). Make offline sync robust and show sync status.
- **AI trust.** Vendors stress human-in-the-loop (Intelex, VelocityEHS, Vector, Cority's AI Control Center), and Enablon's poll found only 2% have AI "embedded and delivering value." **Pitch:** every AI output carries clause/page citations and an approval step, with an AI activity log.

---

## D. Innovative ideas for a document/audit-centric app (AI-assisted)

These are ordered roughly by value against build effort, given existing documents, audits, NCs, standards/clauses, reminders and the AI helper.

1. **AI gap assessment from uploaded documents ("Readiness Scan").**
   - The customer uploads their existing H&S manual, procedures, forms and records.
   - The AI splits them into sections and maps each passage to ISO 45001 clauses (4.1 to 10.3, plus the 2024 climate amendment) **and** to IHSA COR 2020 questions (e.g. "1.1.10 policy reviewed at least annually").
   - Output: a **clause-level coverage heat-map** showing covered, weak or missing, with citations to page and paragraph. It also generates NCs/OFIs and draft tasks for gaps.
   - **Two distinct checks:**
     - *Documented* (a procedure exists), which corresponds to COR "Documentation" verification.
     - *Implemented* (records prove use), using dated records, signatures and frequency.
   - The second check addresses the common certification failure of "missing proof that the documents are used" (https://ifactoryapp.com/ehs-management/iso-45001-implementation-guide-software-audits-evidence).
   - **Competitors doing similar:** leadity, Narrate, iFactory and Interfacing claim document-to-clause mapping; mostly unproven niche players (https://leadity.de/en/solutions/iso-45001/, https://narratecompliance-site.pages.dev/iso-45001, https://interfacing.com/iso-45001-occupational-health-safety-compliance). **None of the major EHS vendors I researched markets this explicitly.**
2. **Continuous evidence-to-clause auto-mapping, the "living compliance binder."**
   - Every new document, audit response, inspection, training record or CA closure is auto-tagged to clauses and COR questions; the user confirms with one click.
   - The binder is always current and exportable per standard or element as an indexed PDF/ZIP with a cover sheet.
   - It can be shared through an expiring, watermarked auditor link, beating SALUS's Trust Portal by adding ISO clauses as well as COR.
3. **Audit Readiness Score.**
   - Per standard, element and site: weighted by COR points (e.g. Element 14 = 76/554), LQ status (any failed LQ shows red), evidence freshness (e.g. "policy reviewed < 12 months"), and record sampling (e.g. "≥ X monthly inspections in the last 12 months").
   - Shows a projected COR score with the threshold line. **The threshold is unverified; make it configurable.**
   - Adds a **"What moves the needle"** list: the cheapest actions that add the most points.
4. **COR 2020 pack for Ontario.**
   - Pre-loaded 14 elements and questions with points, LQ flags and verification technique.
   - **Interview and observation workflows**: sampling planner, interview question sets, observation checklists.
   - Annual maintenance-audit scheduler for years 2 and 3, with a recert reminder in year 4.
   - AuditSoft-ready export.
   - Multi-standard crosswalk: COR 2020 ↔ ISO 45001 ↔ CSA Z1000 [K], so one evidence item satisfies several requirements.
5. **AI Mock Auditor.**
   - Generates a sampled internal audit plan from risk, previous findings and readiness score.
   - Suggests interview questions per role, and drafts findings with objective-evidence wording (the go2HR guidance says each score must be supported by objective evidence).
   - "Challenge mode" plays the role of a certification-body auditor and asks for evidence for clause X; it flags weak answers.
6. **Legislative change impact analysis.**
   - Ingest Ontario e-Laws/Gazette, or license CCOHS enviroOSH Ontario monthly updates.
   - Diff the amended regulation; AI identifies the affected obligations in the customer's legal register.
   - Then: **which controlled documents, training modules, risk assessments and checklists cite them** → auto-create revision tasks plus a "compliance evaluation" record (ISO 45001 clause 9.1.2).
   - Same engine for the standard revision: **ISO 45001:2018 → 2027 transition assistant** using a clause crosswalk.
7. **Obligation extraction from any uploaded requirement.** Generalize Intelex/Benchmark "Permit AI" to client contract H&S specs, insurer requirements, MLITSD orders and site-specific rules. The output is obligations with citations, then owners, recurring reminders and the calendar.
8. **AI document drafting grounded in the customer's context.**
   - Draft missing procedures from a gap result (e.g. contractor management, MOC, records control — the new COR 2020 requirements) using company data (sites, roles, hazards).
   - Runs through the normal approval workflow, with **"what changed" summaries** and auto-generated read & acknowledge quizzes.
9. **NC/CAPA intelligence.**
   - AI root-cause suggestions (5-Why scaffold).
   - Detection of duplicate and recurring NCs across sites and audits.
   - Effectiveness-check scheduling: AI proposes a verification method and date, then later checks whether similar findings recurred.
   - Incident or NC → recommended training (Vector's idea), mapped to the training matrix.
10. **Management review generator.** Auto-compiles the ISO 45001 9.3 and COR Element 14 inputs into a draft deck and minutes, with an action log:
    - audit results, NCs and CAs;
    - incidents and KPIs;
    - legal compliance evaluation;
    - objectives;
    - consultation and participation;
    - risks and opportunities;
    - changes.
11. **Paper-to-digital and photo AI.** Paper Sync-style capture of legacy checklists and sign-in sheets; Lens-style hazard detection that pre-fills observations. Useful for onboarding historical evidence into the binder.
12. **"Ask your compliance system."** Natural-language Q&A over documents, audits and records with citations, e.g. "show evidence our policy was reviewed in the last 12 months" or "which sites missed monthly JHSC inspections?". Answers come with links, which supports auditor interviews.
13. **Ontario specifics to bundle:**
    - JHSC/H&S rep workflows: monthly inspections and minutes [K];
    - O. Reg. 297/13 awareness-training tracking [K];
    - critical-injury notification workflow (MLITSD timing unverified);
    - **WSIB Form 7** data capture, either as an approved-format export or through the B2B Form 7 XML eService, with deadline countdown and the worker-copy step (avoids the $250 penalties).
14. **Trust and governance features:** per-tenant AI on/off; citations on every AI claim; human approval gate; AI action log; "no training on your data" statement (SafetyCulture states this explicitly); Canadian data residency, which matters for Ontario public-sector and some private buyers [K].
15. **Pricing and positioning:** unlimited acknowledge-only or field users per site; included Ontario legal register; flat SMB tier. This targets Workhub's ~$3–4/user anchor from above with management-system depth, and undercuts SafetyCulture's $24–29/seat.

---

## Unverified or gaps (please validate before relying on them)

- The COR pass threshold (commonly 80% overall / 50% per element / all LQs) is not in the audit tool. Check the IHSA COR 2020 Program Guideline.
- The WSIB Form 7 deadline conflicts (3 vs 7 business days); the MLITSD critical-injury timing comes from a secondary source.
- I could not determine AI features or ISO 45001 specifics for Enablon, SAI360, ProcessMAP or ISOPro. I could not confirm ISOPro's Canadian availability.
- Nothing found for "Safety Mobile," "MySafetyPal," "Worksite," or Raken COR features. Workhub has no confirmed COR element tooling.
- Pricing is quote-only or unverified for SALUS, SiteDocs (~$49 is third-party), Donesafe, KPA, Cority, Intelex and VelocityEHS. Effivity listings conflict.
- Whether Intelex still integrates Enhesa today is unconfirmed (the announcement is from 2013).
- Whether AuditSoft has a public API is unverified.
- Matrix cells for document control, management review, KPI and SSO at enterprise vendors are partly from background knowledge [K], not re-checked this session.
- All AI accuracy or time-saving figures are vendor-reported (e.g. SALUS 95.01%, SiteDocs "50% less auditing time," Benchmark "hours to minutes").
