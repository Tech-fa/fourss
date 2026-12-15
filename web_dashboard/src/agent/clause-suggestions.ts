/**
 * How the connected agent suggests clause evidence for a record.
 * Keep in sync with web_backend/src/agent-helper/clause-suggestions.ts.
 */
export const CLAUSE_SUGGESTION_GUIDE = `Clause suggestions for records.

An administrator reviews every suggestion before it becomes an evidence link. You prepare suggestions; a person accepts or rejects each one on the record's Clauses panel.

Call api_access first. On every /ai request send header X-AI-Model with the model id you run on (required). Optionally send X-AI-Client.

1. GET /ai/records/:recordType/:recordId/context with ai_suggestions:read (and read access to the record). Read record title, text, pages (for PDF documents), attachment texts, and candidateClauses. Only suggest clause ids from candidateClauses (ISO 45001 and COR active versions; no clause body text).

2. POST /ai/clause-suggestions { recordType, recordId, recordVersionId?, suggestions: [{ clauseId, rationale, citation }] } with ai_suggestions:create. At most 50 suggestions per call. Each citation must quote the passage exactly (20–1000 characters after whitespace collapse) from the cited document version or record text; include page for PDF when the passage is on one page. The server verifies citations.

3. Tell the user to review pending items under AI suggestions on the record. Never call PUT /ai/clause-suggestions/:id/decision (human only; agents are refused with AI_005).

Record types match GET /evidence/record-types. Common examples: document, non_conformity, risk_assessment, audit_finding.

User phrases: "suggest clauses for this record", "which COR questions does this inspection prove".`;