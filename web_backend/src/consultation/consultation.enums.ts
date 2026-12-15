export enum ConsultationIsoItem {
  CONSULT_INTERESTED_PARTIES = 'consult_interested_parties',
  CONSULT_POLICY = 'consult_policy',
  CONSULT_ROLES = 'consult_roles',
  CONSULT_LEGAL_REQUIREMENTS = 'consult_legal_requirements',
  CONSULT_OBJECTIVES = 'consult_objectives',
  CONSULT_OUTSOURCING_CONTRACTORS = 'consult_outsourcing_contractors',
  CONSULT_MONITORING = 'consult_monitoring',
  CONSULT_AUDIT_PROGRAMME = 'consult_audit_programme',
  CONSULT_IMPROVEMENT = 'consult_improvement',
  PARTICIPATE_MECHANISMS = 'participate_mechanisms',
  PARTICIPATE_HAZARD_IDENTIFICATION = 'participate_hazard_identification',
  PARTICIPATE_HAZARD_ACTIONS = 'participate_hazard_actions',
  PARTICIPATE_COMPETENCE_TRAINING = 'participate_competence_training',
  PARTICIPATE_COMMUNICATION = 'participate_communication',
  PARTICIPATE_CONTROLS = 'participate_controls',
  PARTICIPATE_INVESTIGATIONS = 'participate_investigations',
}

export enum ConsultationMethod {
  MEETING = 'meeting',
  SURVEY = 'survey',
  TOOLBOX_TALK = 'toolbox_talk',
  COMMITTEE = 'committee',
  INTERVIEW = 'interview',
  OTHER = 'other',
}

export const CONSULTATION_RECORD_TYPES = {
  DOCUMENT: 'document',
  RISK_ASSESSMENT: 'risk_assessment',
  HAZARD: 'hazard',
  AUDIT_PROGRAMME: 'audit_programme',
  NC_INVESTIGATION: 'nc_investigation',
} as const;

export type ConsultationRecordType =
  (typeof CONSULTATION_RECORD_TYPES)[keyof typeof CONSULTATION_RECORD_TYPES];