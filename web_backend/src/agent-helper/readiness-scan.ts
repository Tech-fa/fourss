/**
 * How the connected agent drafts a gap assessment via readiness scan.
 * The same text lives in web_dashboard/src/agent/readiness-scan.ts.
 * helper-broker.spec.ts fails if the two copies drift.
 */
export const READINESS_SCAN_GUIDE = `AI readiness scan (draft gap assessment from documents).

A person reviews every finding before it updates the gap assessment. You gather evidence and post findings; a person accepts or rejects each one on the assessment.

Call api_access first. On every /ai readiness request send header X-AI-Model with the model id you run on (required). Optionally send X-AI-Client.

1. POST /ai/readiness-scans with gap_assessments:create — title, teamId, templateId, standardVersionId, and sourceDocumentIds (customer OH&S manuals and procedures uploaded as documents). This creates a draft gap assessment and a scan in status collecting.

2. GET /ai/readiness-scans/:id/context with ai_suggestions:read. Read sources (readable flag, page counts, index status), gap items grouped by clause with question text, documentedScale and implementedScale level keys, and implementedWindowStart/End for record dates.

3. For each readable document source, GET /documents/:id/text and read pages. Quote passages exactly (20–1000 characters after whitespace collapse). For PDFs include the page number where the passage appears; never invent a page. For DOCX or images, page is null.

4. For implemented aspect findings, read evidence records with GET /ai/records/:recordType/:recordId/context. Each implemented finding needs at least one record citation whose record date falls inside the implemented window, unless the proposed result is the scale lowest value — then list searchedSourceIds and omit citations.

5. POST /ai/readiness-scans/:id/findings in batches of up to 100 with ai_suggestions:create. Each finding: gapItemId, aspect (documented or implemented), proposedResult (a scale level key), findingText, citations[], and searchedSourceIds when using the lowest value without citations. Work clause by clause through the template.

6. POST /ai/readiness-scans/:id/complete when every applicable item has a documented and implemented finding (not applicable items excepted).

Tell the user to open the gap assessment to review AI findings. Never call PUT /ai/gap-findings/:id/decision (human only; agents are refused with AI_005).

User phrases: "run a readiness scan on our OH&S manual", "scan our manual", "draft a gap assessment", "gap analysis from our documents".`;