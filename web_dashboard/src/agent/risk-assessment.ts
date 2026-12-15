/**
 * Risk assessment procedures for the connected agent.
 * Keep in sync with web_backend/src/agent-helper/risk-assessment.ts (helper-broker.spec.ts).
 */
export const RISK_ASSESSMENT_GUIDE = `Risk assessments and hazard identification (ISO 45001 6.1.2).

Workflow: pick or create a risk assessment for a site (site and optional area are required on the assessment), add participants (workers who took part, with non-managerial flags), link hazards to the assessment, then add risks with exposure (groups, count, activity type, area, hazard, job roles) and legal requirement links from the legal register.

Each risk is scored three times via PUT /risks/assessments/:assessmentId/risks/:riskId/rpn with type inherent, current or residual (initial is an alias for current). Record existing controls with hierarchy levels via /controls endpoints. Planned controls remain immediate actions on the risk (parent type risk) with hierarchy_level.

OpenAPI: Risks and Hazards tags. Read legal links with GET /legal/requirements/by-record?recordType=risk&recordId= or recordType=risk_control.

Do not submit forms unless the user asked; they confirm saves in the UI.`