/**
 * Worker suggestions and concerns (named or anonymous).
 * The same text lives in web_backend/src/agent-helper/worker-concerns.ts.
 * helper-broker.spec.ts fails if the two copies drift.
 */
export const WORKER_CONCERNS_GUIDE = `Worker suggestions and concerns.

Submit. Any signed-in user opens /do/concerns/new or POST /worker-concerns with kind (suggestion or concern), title, description, optional siteId and siteAreaId, anonymous (boolean), and optional photos on multipart field photos. Anonymous submissions return trackingCode once (12 characters). Named submissions store submitted_by. Do not log or expose the submitter on anonymous items.

My list. GET /worker-concerns/my lists only named submissions for the caller with status and response.

Track anonymous. POST /worker-concerns/track with { code } (rate limit 10 attempts per user per hour). Returns status and response only.

Handlers. GET /worker-concerns with filters kind, status, siteId, fromDate, toDate and status counts. GET /worker-concerns/:id for detail (handlers never see submittedBy on anonymous rows). PUT /worker-concerns/:id for assignee and site correction. PUT /worker-concerns/:id/response with response text (notifies named submitter). POST /worker-concerns/:id/status through submitted → under_review → responded → closed; closing requires a response.

Actions. POST /actions with parentType worker_concern and parentId set to the concern id.

Settings. GET/PUT /worker-concerns/settings with handlingTeamId (subject worker_concern_settings).`;