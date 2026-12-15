/**
 * How the connected agent runs a psychosocial survey.
 * Identical copy: web_backend/src/agent-helper/psychosocial-survey.ts
 */
export const PSYCHOSOCIAL_SURVEY_GUIDE = `Run a psychosocial survey for the plant.

Call api_access first. Use the OpenAPI document for every backend call.

Templates. GET /psychosocial-surveys/templates lists them. GET /psychosocial-surveys/templates/:id reads dimensions, hazard types, thresholds and questions. POST /psychosocial-surveys/templates creates one. PUT updates a template that no survey uses. POST /psychosocial-surveys/templates/:id/copy duplicates the starter or any template for editing.

Surveys. POST /psychosocial-surveys creates a draft with templateId, title, opensAt, closesAt, minGroupSize (default 5, allowed 3–20), and audiences (teamId and/or siteId). POST /psychosocial-surveys/:id/open invites everyone in those teams or with primary site in those sites and notifies them. Workers respond at /surveys/:id/respond in the dashboard.

Responses. GET /surveys/:id/questions needs an open invitation. POST /surveys/:id/responses sends answers as { questionId, value } pairs on a 1–5 agreement scale. teamId is required only when the worker belongs to several audience teams.

Results. After POST /psychosocial-surveys/:id/close (or the nightly job past closesAt), GET /psychosocial-surveys/:id/results?groupBy=site or team returns dimension indices per group. Groups below minGroupSize are suppressed with no values.

Signals. GET /psychosocial-surveys/signals?hazardTypeId=&teamId=&siteId= lists adverse group results. They appear on hazards of that type and as survey inputs on matching risk assessments. POST /risks/assessments/:id/survey-signals/:signalId links an input; DELETE removes the link. Assessment update permission on the assessment team is required.

Dashboard. /plan/psychosocial-surveys lists surveys. /plan/psychosocial-surveys/templates manages templates. /plan/psychosocial-surveys/:id/results reads aggregates. /surveys/:id/respond is the worker page (375px friendly). My surveys is on the home view.

Ask the user for team or site audience, dates, and title. Do not submit the respond form for them.`;