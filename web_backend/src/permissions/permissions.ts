export enum PermissionEnum {
  CREATE = "create",
  READ = "read",
  UPDATE = "update",
  DELETE = "delete",
  MANAGE = "manage",
}

export const actions = ["create", "read", "update", "delete"];

export const teamsPermission = {
  subject: "teams",
  label: "Team",
  actions: actions,
  service_tag: "teams",
  base_route: "admin/teams",
};

export const permissionPermission = {
  subject: "permissions",
  label: "Permission",
  actions: actions,
  service_tag: "permission",
  base_route: "admin/permissions/roles",
  entity_route: "admin/permissions/roles/@@id@@",
};
export const dataResidencyPermission = {
  subject: "data_residency",
  label: "Data residency",
  actions: ["read"],
  service_tag: "residency",
  base_route: "admin/data-residency",
};

export const userPermission = {
  subject: "users",
  label: "User",
  actions: actions,
  service_tag: "user",
  base_route: "admin/users",
  entity_route: "admin/users/@@id@@",
  submodules: [dataResidencyPermission],
};

export const remindersPermission = {
  subject: "reminders",
  label: "Reminders",
  actions: actions,
  service_tag: "reminders",
  base_route: "admin/reminders",
};

export const inboxPermission = {
  subject: "inbox",
  label: "Inbox",
  actions: ["read"],
  service_tag: "inbox",
  base_route: "inbox",
};

export const purgePermission = {
  subject: "purge",
  label: "Purge",
  actions: ["read", "delete"],
  service_tag: "purge",
  base_route: "admin/purge",
};

export const importsPermission = {
  subject: "imports",
  label: "Imports",
  actions: ["read", "create"],
  service_tag: "imports",
  base_route: "admin/imports",
  module_included: true,
};

export const approvalStrategyPermission = {
  subject: "approval_strategies",
  label: "Approval Strategy",
  actions: actions,
  service_tag: "documents",
  base_route: "plan/documents/settings",
  entity_route: "plan/documents/approval-strategies/@@id@@/edit",
  entityName: "ApprovalStrategy",
};

export const documentAcknowledgementPermission = {
  subject: "document_acknowledgements",
  label: "Document Acknowledgement",
  actions: actions,
  service_tag: "documents",
  base_route: "plan/documents/settings",
  entity_route: "plan/documents/document-acknowledgements/@@id@@/edit",
  entityName: "DocumentAcknowledgement",
};

export const DocumentTypePermission = {
  subject: "document_types",
  label: "Document Type",
  actions: actions,
  service_tag: "documents",
  base_route: "plan/documents/settings",
};

export const DocumentTemplatePermission = {
  subject: "document_templates",
  label: "Document Template",
  actions: actions,
  service_tag: "documents",
  base_route: "plan/documents/settings?tab=2",
  entityName: "DocumentTemplate",
  entity_route: "plan/documents/settings/templates/@@id@@",
};

export const changeRequestPermission = {
  subject: "change_requests",
  label: "Change Request",
  actions: actions,
  service_tag: "documents",
  base_route: "plan/documents/change-requests",
  entityName: "ChangeRequest",
};

export const DocumentPermission = {
  subject: "documents",
  label: "Document",
  actions: [...actions, "override_approve", "read_text", "review"],
  submodules: [
    DocumentTypePermission,
    approvalStrategyPermission,
    documentAcknowledgementPermission,
    changeRequestPermission,
    DocumentTemplatePermission,
  ],
  service_tag: "documents",
  base_route: "plan/documents",
  entity_route: "plan/documents/@@id@@",
  entityName: "Document",
  module_included: true,
  management_review_data_included: true,
};

export const standardCrosswalksPermission = {
  subject: "standard_crosswalks",
  label: "Standard crosswalks",
  actions: actions,
  service_tag: "standards",
  base_route: "plan/standards/crosswalks",
};

export const standardsPermission = {
  subject: "standards",
  label: "Standard",
  actions: actions,
  service_tag: "standards",
  base_route: "plan/standards",
  entity_route: "plan/standards/@@id@@",
  entityName: "StandardImplementation",
  module_included: true,
  submodules: [standardCrosswalksPermission],
};

export const standardLibraryPermission = {
  subject: "standard_library",
  label: "Standards Library",
  actions: actions,
  service_tag: "standards",
  base_route: "plan/standards/library",
};

export const playgroundsPermission = {
  subject: "playgrounds",
  label: "Playground",
  actions: actions,
  service_tag: "playgrounds",
  base_route: "plan/playground",
  entityName: "Playground",
  module_included: true,
};

export const integrationsPermission = {
  subject: "integrations",
  label: "Integration",
  actions: actions,
  service_tag: "integrations",
  base_route: "plan/integrations",
  entity_route: "plan/integrations/@@id@@",
  entityName: "Integration",
  module_included: true,
};

export const consultationRecordsPermission = {
  subject: "consultation_records",
  label: "Consultation record",
  actions: actions,
  service_tag: "consultation",
  base_route: "do/consultation",
  entity_route: "do/consultation/@@id@@",
  entityName: "ConsultationRecord",
  module_included: true,
};

export const riskAssessmentPermission = {
  subject: "risk_assessments",
  label: "Risk Assessment",
  actions: actions,
  service_tag: "risk",
  base_route: "plan/risk-management",
  entity_route: "plan/risk-management/assessments/@@id@@",
  entityName: "RiskAssessment",
};

export const psychosocialSurveysPermission = {
  subject: "psychosocial_surveys",
  label: "Psychosocial Survey",
  actions: actions,
  service_tag: "psychosocial_surveys",
  base_route: "plan/psychosocial-surveys",
  entity_route: "plan/psychosocial-surveys/@@id@@/results",
  entityName: "PsySurvey",
};

export const riskSettingPermission = {
  subject: "risk_settings",
  label: "Matrix Setting",
  actions: actions,
  service_tag: "risk",
  base_route: "plan/risk-management/settings?currentTab=1",
  entityName: "RiskSetting",
};

export const riskOperationalControlPermission = {
  subject: "risk_operational_controls",
  label: "Action Item",
  actions: actions,
  service_tag: "risk",
  base_route: "plan/risk-management/assessments/@@id@@",
  entity_route: "plan/risk-management/assessments/@@id@@",
  entityName: "RiskOperationalControl",
  user_task_included: true,
};

export const riskActivityPermission = {
  subject: "risk_activities",
  label: "Activity",
  actions: actions,
  service_tag: "risk",
  base_route: "plan/risk-management/settings?currentTab=2",
  entityName: "RiskActivity",
};

export const riskFactorPermission = {
  subject: "risk_factors",
  label: "Factor",
  actions: actions,
  service_tag: "risk",
  base_route: "plan/risk-management/settings?currentTab=0",
  entityName: "RiskFactor",
};

export const riskRangePermission = {
  subject: "risk_ranges",
  label: "Range",
  actions: actions,
  service_tag: "risk",
  base_route: "plan/risk-management/settings?currentTab=0",
  entityName: "RiskRange",
};

export const riskPermission = {
  subject: "risks",
  label: "Risk",
  actions: [...actions, "assign_rpn"],
  service_tag: "risk",
  base_route: "plan/risk-management/assessments/@@id@@",
  entity_route: "plan/risk-management/assessments/@@id@@/risks/@@id@@",
  entityName: "Risk",
};

export const ohsOpportunitiesPermission = {
  subject: "ohs_opportunities",
  label: "OH&S Opportunity",
  actions: actions,
  service_tag: "ohs_opportunity",
  base_route: "plan/ohs-opportunities",
  entity_route: "plan/ohs-opportunities/@@id@@",
  entityName: "OhsOpportunity",
};

export const ohsMeetingsPermission = {
  subject: "ohs_meetings",
  label: "OH&S Meeting",
  actions: [...actions, "approve"],
  service_tag: "ohs_meetings",
  base_route: "plan/ohs-meetings",
  entity_route: "plan/ohs-meetings/@@id@@",
  entityName: "OhsMeeting",
};

export const riskTypesPermission = {
  subject: "risk_types",
  label: "Risk Type",
  actions: actions,
  service_tag: "risk",
  base_route: "plan/risk-management/settings?currentTab=3",
  entityName: "RiskType",
};

export const riskManagementPermission = {
  subject: "risk_management",
  label: "Risk Management",
  actions: [],
  service_tag: "risk",
  base_route: "plan/risk-management",
  submodules: [
    riskAssessmentPermission,
    riskPermission,
    riskSettingPermission,
    riskOperationalControlPermission,
    riskActivityPermission,
    riskFactorPermission,
    riskRangePermission,
    riskTypesPermission,
    psychosocialSurveysPermission,
    ohsOpportunitiesPermission,
    ohsMeetingsPermission,
  ],
  module_included: true,
};

export const hazardTypePermission = {
  subject: "hazard_types",
  label: "Hazard Type",
  actions: actions,
  service_tag: "hazards",
  base_route: "plan/hazards/settings?tab=0",
};

export const hazardsPermission = {
  subject: "hazards",
  label: "Hazard",
  actions: actions,
  service_tag: "hazards",
  base_route: "plan/hazards",
  entity_route: "plan/hazards/@@id@@",
  submodules: [hazardTypePermission],
  module_included: true,
};

export const legalInstrumentsPermission = {
  subject: "legal_instruments",
  label: "Legal Instrument",
  actions: actions,
  service_tag: "legal",
  base_route: "plan/legal-register/instruments",
  entity_route: "plan/legal-register/instruments/@@id@@",
  entityName: "LegalInstrument",
};

export const legalRequirementsPermission = {
  subject: "legal_requirements",
  label: "Legal Requirement",
  actions: [...actions, "accept"],
  service_tag: "legal",
  base_route: "plan/legal-register",
  entity_route: "plan/legal-register/requirements/@@id@@",
  entityName: "LegalRequirement",
};

export const legalPacksPermission = {
  subject: "legal_packs",
  label: "Legal Pack",
  actions: ["read", "create"],
  service_tag: "legal",
  base_route: "plan/legal-register/settings",
  entityName: "LegalPack",
};

export const legalTopicsPermission = {
  subject: "legal_topics",
  label: "Legal Topic",
  actions: actions,
  service_tag: "legal",
  base_route: "plan/legal-register/settings",
  entityName: "LegalTopic",
};

export const legalRegisterPermission = {
  subject: "legal_register",
  label: "Legal Register",
  actions: [],
  service_tag: "legal",
  base_route: "plan/legal-register",
  submodules: [
    legalInstrumentsPermission,
    legalRequirementsPermission,
    legalPacksPermission,
    legalTopicsPermission,
  ],
  module_included: true,
};

export const sitesPermission = {
  subject: "sites",
  label: "Site",
  actions: actions,
  service_tag: "sites",
  base_route: "admin/sites",
  entity_route: "admin/sites/@@id@@",
  entityName: "Site",
  module_included: true,
};

export const hoursWorkedPermission = {
  subject: "hours_worked",
  label: "Hours Worked",
  actions: actions,
  service_tag: "hours_worked",
  base_route: "organization/hours-worked",
  module_included: true,
};

export const contractorsPermission = {
  subject: "contractors",
  label: "Contractor",
  actions: actions,
  service_tag: "contractors",
  base_route: "operations/contractors",
  entity_route: "operations/contractors/@@id@@",
  module_included: true,
};

export const jobRolesPermission = {
  subject: "job_roles",
  label: "Job Role",
  actions: actions,
  service_tag: "job_roles",
  base_route: "admin/job-roles",
  entityName: "JobRole",
  module_included: true,
};

export const organizationProfilePermission = {
  subject: "organization_profile",
  label: "Organization Profile",
  actions: ["read", "update"],
  service_tag: "organization",
  base_route: "context-of-organization/profile",
  module_included: true,
};

export const ohsScopePermission = {
  subject: "ohs_scope",
  label: "OH&S Scope",
  actions: ["read", "update"],
  service_tag: "organization",
  base_route: "context-of-organization/scope",
  module_included: true,
};

export const issuesPermission = {
  subject: "issues",
  label: "Context Issue",
  actions: actions,
  service_tag: "organization",
  base_route: "context-of-organization/issues",
  entity_route: "context-of-organization/issues/@@id@@",
  module_included: true,
};

export const interestedPartiesPermission = {
  subject: "interested_parties",
  label: "Interested Party",
  actions: actions,
  service_tag: "organization",
  base_route: "context-of-organization/interested-parties",
  entity_route: "context-of-organization/interested-parties/@@id@@",
  module_included: true,
};

export const nonConformityTypePermission = {
  subject: "non_conformity_types",
  label: "Non-Conformity Type",
  actions: actions,
  service_tag: "non_conformities",
  base_route: "act/non-conformities/types",
};

export const nonConformityRiskLevelPermission = {
  subject: "non_conformity_risk_levels",
  label: "Non-Conformity Risk Level",
  actions: actions,
  service_tag: "non_conformities",
  base_route: "act/non-conformities/risk-levels",
};

export const ncCauseCategoriesPermission = {
  subject: "nc_cause_categories",
  label: "NC Cause Category",
  actions: actions,
  service_tag: "non_conformities",
  base_route: "act/non-conformities/cause-categories",
};

export const nonConformityRepresentativePermission = {
  subject: "non_conformity_representatives",
  label: "Non-Conformity Representative",
  actions: actions,
  service_tag: "non_conformities",
  base_route: "act/non-conformities/representatives",
};

export const nonConformityCorrectiveActionPermission = {
  subject: "non_conformity_corrective_actions",
  label: "Corrective Action",
  actions: actions,
  service_tag: "non_conformities",
  base_route: "act/non-conformities",
};

export const caChangeRequestPermission = {
  subject: "ca_change_requests",
  label: "Corrective Action Change Request",
  actions: actions,
  service_tag: "non_conformities",
  base_route: "act/non-conformities",
};

export const immediateActionPermission = {
  subject: "immediate_actions",
  label: "Immediate Action",
  actions: actions,
  service_tag: "non_conformities",
  base_route: "act/non-conformities",
  entityName: "ImmediateAction",
};

export const actionChangeRequestPermission = {
  subject: "action_change_requests",
  label: "Action Change Request",
  actions: actions,
  service_tag: "actions",
  base_route: "tasks/immediate-actions",
  entityName: "ActionChangeRequest",
};

export const signaturesPermission = {
  subject: "signatures",
  label: "Signature",
  actions: ["create", "read"],
  service_tag: "signatures",
  base_route: "tasks",
};

export const evidenceLinksPermission = {
  subject: "evidence_links",
  label: "Evidence Link",
  actions: actions,
  service_tag: "evidence",
  base_route: "plan/documents",
};

export const evidenceRulesPermission = {
  subject: "evidence_rules",
  label: "Evidence Rules",
  actions: actions,
  service_tag: "evidence",
  base_route: "admin/evidence-rules",
};

export const aiSettingsPermission = {
  subject: "ai_settings",
  label: "AI Settings",
  actions: ["read", "update"],
  service_tag: "ai",
  base_route: "admin/ai",
};

export const aiCallLogsPermission = {
  subject: "ai_call_logs",
  label: "AI Call Log",
  actions: ["read"],
  service_tag: "ai",
  base_route: "admin/ai",
};

export const aiSuggestionsPermission = {
  subject: "ai_suggestions",
  label: "AI Suggestions",
  actions: ["create", "read", "update"],
  service_tag: "ai",
  base_route: "plan/documents",
};

export const aiAssistantsPermission = {
  subject: "ai_assistants",
  label: "AI assistants",
  actions: [],
  service_tag: "ai",
  base_route: "admin/ai",
  module_included: true,
  submodules: [
    aiSettingsPermission,
    aiCallLogsPermission,
    aiSuggestionsPermission,
  ],
};

export const evidenceBinderPermission = {
  subject: "evidence_binder",
  label: "Evidence Binder",
  actions: ["read", "update"],
  service_tag: "evidence",
  base_route: "check/evidence-binder",
  module_included: true,
};

export const immediateActionEvidencePermission = {
  subject: "immediate_action_evidence",
  label: "Immediate Action Evidence",
  actions: actions,
  service_tag: "non_conformities",
  base_route: "act/non-conformities",
};

export const rootCauseAnalysisPermission = {
  subject: "root_cause_analyses",
  label: "Root Cause Analysis",
  actions: actions,
  service_tag: "non_conformities",
  base_route: "act/non-conformities",
};

export const investigationPermission = {
  subject: "investigations",
  label: "Investigation",
  actions: actions,
  service_tag: "non_conformities",
  base_route: "act/non-conformities",
};

export const investigationEvidencePermission = {
  subject: "investigation_evidence",
  label: "Investigation Evidence",
  actions: actions,
  service_tag: "non_conformities",
  base_route: "act/non-conformities",
};

export const caEffectivenessEvidencePermission = {
  subject: "ca_effectiveness_evidence",
  label: "Corrective Action Effectiveness Evidence",
  actions: actions,
  service_tag: "non_conformities",
  base_route: "act/non-conformities",
};

export const rcaFiveWhyStepPermission = {
  subject: "rca_five_why_steps",
  label: "Five Whys",
  actions: actions,
  service_tag: "non_conformities",
  base_route: "act/non-conformities",
};

export const auditRolePermission = {
  subject: "audit_roles",
  label: "Audit Role",
  actions: actions,
  service_tag: "audits",
  base_route: "check/audits/settings",
};

export const auditPersonnelPermission = {
  subject: "audit_personnels",
  label: "Audit Personnel",
  actions: actions,
  service_tag: "audits",
  base_route: "check/audits/settings",
};

export const auditorCompetencePermission = {
  subject: "auditor_competence",
  label: "Auditor Competence",
  actions: actions,
  service_tag: "audits",
  base_route: "check/audits/settings",
};

export const auditDocumentTypePermission = {
  subject: "audit_document_types",
  label: "Audit Document Type",
  actions: actions,
  service_tag: "audits",
  base_route: "check/audits/settings",
};

export const auditActivityTypePermission = {
  subject: "audit_activity_types",
  label: "Audit Activity Type",
  actions: actions,
  service_tag: "audits",
  base_route: "check/audits/settings",
};

export const auditChecklistDefinitionPermission = {
  subject: "audit_checklist_definitions",
  label: "Audit Checklist",
  actions: actions,
  service_tag: "audits",
  base_route: "check/audits/settings",
};

const auditInstanceActions = [
  ...actions,
  "generate_report",
  "preview_report",
  "issue_report",
];

export const auditInstancePermission = {
  subject: "audit_instances",
  label: "Audit Instance",
  actions: auditInstanceActions,
  service_tag: "audits",
  base_route: "check/audits",
  entity_route: "check/audits/@@id@@",
  entityName: "AuditInstance",
};

export const auditChecklistResponsePermission = {
  subject: "audit_checklist_responses",
  label: "Audit Checklist Response",
  actions: actions,
  service_tag: "audits",
  base_route: "check/audits",
  entity_route: "check/audits/@@id@@",
};

export const auditFindingPermission = {
  subject: "audit_findings",
  label: "Audit Finding",
  actions: actions,
  service_tag: "audits",
  base_route: "check/audits",
  entity_route: "check/audits/@@id@@",
  entityName: "AuditFinding",
};

export const auditFindingGradesPermission = {
  subject: "audit_finding_grades",
  label: "Audit Finding Grades",
  actions: actions,
  service_tag: "audits",
  base_route: "check/audits/settings",
};

export const auditProgramPermission = {
  subject: "audit_programs",
  label: "Audit Program",
  actions: actions,
  service_tag: "audits",
  base_route: "check/audits",
  entity_route: "check/audits/@@id@@",
  entityName: "AuditProgram",
  module_included: true,
  submodules: [
    auditRolePermission,
    auditPersonnelPermission,
    auditDocumentTypePermission,
    auditActivityTypePermission,
    auditChecklistDefinitionPermission,
    auditInstancePermission,
    auditChecklistResponsePermission,
    auditFindingPermission,
    auditFindingGradesPermission,
    auditorCompetencePermission,
  ],
};

export const workerConcernSettingsPermission = {
  subject: "worker_concern_settings",
  label: "Worker Concern Settings",
  actions: actions,
  service_tag: "worker_concerns",
  base_route: "do/concerns/settings",
};

export const workerConcernsPermission = {
  subject: "worker_concerns",
  label: "Worker Suggestions and Concerns",
  actions: ["read", "update", "delete"],
  service_tag: "worker_concerns",
  base_route: "do/concerns",
  entity_route: "do/concerns/@@id@@",
  entityName: "WorkerConcern",
  module_included: true,
  submodules: [workerConcernSettingsPermission],
};

export const gapTemplatesPermission = {
  subject: "gap_templates",
  label: "Gap Templates",
  actions: actions,
  service_tag: "gap_assessments",
  base_route: "check/gap-assessments/templates",
};

export const gapAssessmentsPermission = {
  subject: "gap_assessments",
  label: "Gap Assessment",
  actions: actions,
  service_tag: "gap_assessments",
  base_route: "check/gap-assessments",
  entity_route: "check/gap-assessments/@@id@@",
  entityName: "GapAssessment",
  module_included: true,
  submodules: [gapTemplatesPermission],
};

export const nonConformityPermission = {
  subject: "non_conformities",
  label: "Non-Conformity",
  actions: actions,
  service_tag: "non_conformities",
  base_route: "act/non-conformities",
  entity_route: "act/non-conformities/@@id@@",
  entityName: "NonConformity",
  module_included: true,
  submodules: [
    nonConformityTypePermission,
    nonConformityRiskLevelPermission,
    nonConformityRepresentativePermission,
    nonConformityCorrectiveActionPermission,
    caChangeRequestPermission,
    immediateActionPermission,
    immediateActionEvidencePermission,
    rootCauseAnalysisPermission,
    investigationPermission,
    investigationEvidencePermission,
    caEffectivenessEvidencePermission,
    rcaFiveWhyStepPermission,
    ncCauseCategoriesPermission,
  ],
};

interface PermissionTree {
  subject: string;
  label: string;
  actions: string[];
  ownerOnlyActions?: string[];
  submodules?: PermissionTree[];
  service_tag: string;
  base_route: string;
  entity_route?: string;
  entityName?: string;
  memberActions?: string[];
  module_included?: boolean;
  management_review_data_included?: boolean;
  eventTypes?: string[];
  user_task_included?: boolean;
}

export const permissions: {
  [key: string]: PermissionTree;
} = {
  teamsPermission,
  permissionPermission,
  userPermission,
  dataResidencyPermission,
  remindersPermission,
  inboxPermission,
  purgePermission,
  importsPermission,
  DocumentTypePermission,
  DocumentPermission,
  DocumentTemplatePermission,
  approvalStrategyPermission,
  documentAcknowledgementPermission,
  changeRequestPermission,
  standardsPermission,
  standardLibraryPermission,
  playgroundsPermission,
  integrationsPermission,
  consultationRecordsPermission,
  auditProgramPermission,
  gapAssessmentsPermission,
  gapTemplatesPermission,
  auditRolePermission,
  auditPersonnelPermission,
  auditDocumentTypePermission,
  auditActivityTypePermission,
  auditChecklistDefinitionPermission,
  auditInstancePermission,
  auditChecklistResponsePermission,
  auditFindingPermission,
  riskManagementPermission,
  hazardsPermission,
  legalRegisterPermission,
  sitesPermission,
  hoursWorkedPermission,
  contractorsPermission,
  jobRolesPermission,
  workerConcernsPermission,
  organizationProfilePermission,
  ohsScopePermission,
  issuesPermission,
  interestedPartiesPermission,
  nonConformityPermission,
  nonConformityTypePermission,
  nonConformityRiskLevelPermission,
  nonConformityRepresentativePermission,
  nonConformityCorrectiveActionPermission,
  caChangeRequestPermission,
  immediateActionPermission,
  actionChangeRequestPermission,
  signaturesPermission,
  evidenceLinksPermission,
  evidenceRulesPermission,
  aiAssistantsPermission,
  aiSettingsPermission,
  aiCallLogsPermission,
  aiSuggestionsPermission,
  evidenceBinderPermission,
  immediateActionEvidencePermission,
  rootCauseAnalysisPermission,
  investigationPermission,
  investigationEvidencePermission,
  caEffectivenessEvidencePermission,
  rcaFiveWhyStepPermission,
  ncCauseCategoriesPermission,
  ohsMeetingsPermission,
};

export const permissionTree: {
  [key: string]: PermissionTree;
} = {
  userPermission,
  dataResidencyPermission,
  permissionPermission,
  remindersPermission,
  purgePermission,
  importsPermission,
  DocumentPermission,
  teamsPermission,
  standardsPermission,
  standardLibraryPermission,
  playgroundsPermission,
  integrationsPermission,
  consultationRecordsPermission,
  auditProgramPermission,
  gapAssessmentsPermission,
  riskManagementPermission,
  hazardsPermission,
  legalRegisterPermission,
  sitesPermission,
  hoursWorkedPermission,
  contractorsPermission,
  jobRolesPermission,
  workerConcernsPermission,
  organizationProfilePermission,
  ohsScopePermission,
  issuesPermission,
  interestedPartiesPermission,
  nonConformityPermission,
  aiAssistantsPermission,
  ohsOpportunitiesPermission,
  ohsMeetingsPermission,
};

export const processOwnerModules: PermissionTree[] = [
  DocumentPermission,
  standardsPermission,
  playgroundsPermission,
  signaturesPermission,
  evidenceLinksPermission,
  evidenceBinderPermission,
];

export const defaultRoles = [
  {
    name: "Admin",
    permissions: [
      {
        subject: "all",
        action: "manage",
      },
    ],
    description: "Admin role gives access to all modules and features",
  },
  {
    name: "Observer",
    permissions: Object.values(permissions)
      .filter(
        (permission) =>
          permission.subject !== userPermission.subject &&
          permission.subject !== purgePermission.subject &&
          permission.actions.includes("read"),
      )
      .map((permission) => ({
        subject: permission.subject,
        action: "read",
      })),
    description:
      "Observer role gives read access to every module except users",
  },
  {
    name: "Process Owner",
    permissions: [
      ...processOwnerModules
        .flatMap((module) => [module, ...(module.submodules ?? [])])
        .flatMap((permission) =>
          permission.actions.map((action) => ({
            subject: permission.subject,
            action,
          })),
        ),
      { subject: sitesPermission.subject, action: "read" },
      { subject: jobRolesPermission.subject, action: "read" },
      { subject: actionChangeRequestPermission.subject, action: "create" },
      { subject: actionChangeRequestPermission.subject, action: "read" },
      { subject: actionChangeRequestPermission.subject, action: "update" },
    ],
    description:
      "Process Owner role gives access to documents and related document settings",
  },
];
