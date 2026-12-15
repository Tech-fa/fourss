/**
 * How the connected agent records worker consultation and reads the participation report.
 * The same text lives in web_backend/src/agent-helper/consultation.ts.
 */
export const CONSULTATION_GUIDE = `Worker consultation and participation.

Call api_access first. Consultation endpoints are under /consultation.

To list consultations on a parent record: GET /consultation?recordType=<type>&recordId=<id>. Registered types are document, risk_assessment, hazard, audit_programme, and nc_investigation.

To add a consultation: POST /consultation with recordType, recordId, topic, isoItem, method, heldAt (epoch ms), optional siteId, inputReceived, response, and participants. Each participant needs userId or name, nonManagerial (boolean), optional workerRepresentative, optional roleNote. At least one participant is required.

The participation report is GET /consultation/participation-report?from=&to= with optional siteId. The dashboard page is /do/consultation/report.

On an open risk assessment, document, hazard, audit programme, or non-conformity investigation, the Consultation panel lists records. Use set_fields and select_option on the consultation dialog; the user clicks Save.

ISO item values use keys like participate_hazard_identification. Methods are meeting, survey, toolbox_talk, committee, interview, or other.`;