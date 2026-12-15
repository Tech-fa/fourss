import { AuditMethod } from './entities/audit-instance.entity';
import { AuditSampleMethod } from './entities/audit-checklist-response.entity';

export const JHSC_RECIPIENT_NAME = 'Joint Health and Safety Committee';

export type AuditReportFindingRow = {
  gradeName: string;
  gradeSortOrder: number;
  citation: string;
  statement: string;
  evidence: string;
};

export type AuditReportSampleRow = {
  questionText: string;
  population: string;
  populationSize: number | null;
  sampleSize: number | null;
  method: string;
  recordIds: string[];
};

export type AuditReportRecipientRow = {
  name: string;
  email: string | null;
  isJhsc: boolean;
};

export type AuditReportFollowUpNc = {
  name: string;
  status: string;
};

export type AuditReportData = {
  auditId: string;
  issueNumber: number;
  objective: string;
  scope: string;
  criteria: string;
  method: string | null;
  auditeeTeams: string[];
  auditeeUsers: string[];
  workerRepUsers: string[];
  workerRepInvolvement: string | null;
  team: Array<{ name: string; role: string }>;
  conclusionConformity: string | null;
  conclusionEffectiveness: string | null;
  findingsByGrade: AuditReportFindingRow[];
  samples: AuditReportSampleRow[];
  samplingLimitations: string | null;
  distribution: AuditReportRecipientRow[];
  followUpSummary: string | null;
  followUpNonConformities: AuditReportFollowUpNc[];
};

export type BuildAuditReportInput = {
  auditId: string;
  issueNumber: number;
  objective: string | null;
  scope: string | null;
  criteria: string | null;
  auditMethod: AuditMethod | null;
  workerRepInvolvement: string | null;
  conclusionConformity: string | null;
  conclusionEffectiveness: string | null;
  samplingLimitations: string | null;
  followUpSummary: string | null;
  distributeToJhsc: boolean;
  auditeeTeams: Array<{ name: string }>;
  auditeeUsers: Array<{ fname: string; lname: string }>;
  workerReps: Array<{ fname: string; lname: string }>;
  teamMembers: Array<{
    personnel: { firstName: string; lastName: string };
    role: { name: string };
  }>;
  findings: Array<{
    title: string;
    description: string | null;
    objectiveEvidence: string | null;
    legalReference: string | null;
    clause: { code: string; title: string } | null;
    grade: { name: string; sortOrder: number };
  }>;
  responses: Array<{
    questionText: string;
    samplePopulation: string | null;
    samplePopulationSize: number | null;
    sampleSize: number | null;
    sampleMethod: AuditSampleMethod | null;
    sampleRecordIds: string[] | null;
  }>;
  recipients: AuditReportRecipientRow[];
  nonConformities: AuditReportFollowUpNc[];
};

function formatMethod(method: AuditMethod | null): string | null {
  if (!method) return null;
  return method === AuditMethod.ON_SITE ? 'on_site' : 'remote';
}

function formatSampleMethod(method: AuditSampleMethod | null): string {
  return method ?? '';
}

function findingCitation(f: BuildAuditReportInput['findings'][0]): string {
  if (f.clause?.code) {
    const title = f.clause.title ? ` — ${f.clause.title}` : '';
    return `${f.clause.code}${title}`;
  }
  return f.legalReference?.trim() || '';
}

export function buildAuditReportData(
  input: BuildAuditReportInput,
): AuditReportData {
  const findingsByGrade = [...input.findings]
    .sort(
      (a, b) =>
        a.grade.sortOrder - b.grade.sortOrder ||
        a.title.localeCompare(b.title),
    )
    .map((f) => ({
      gradeName: f.grade.name,
      gradeSortOrder: f.grade.sortOrder,
      citation: findingCitation(f),
      statement: f.description?.trim() || f.title,
      evidence: f.objectiveEvidence?.trim() || '',
    }));

  const samples = input.responses
    .filter(
      (r) =>
        r.samplePopulation ||
        r.samplePopulationSize != null ||
        r.sampleSize != null ||
        r.sampleMethod ||
        (r.sampleRecordIds && r.sampleRecordIds.length > 0),
    )
    .map((r) => ({
      questionText: r.questionText,
      population: r.samplePopulation ?? '',
      populationSize: r.samplePopulationSize,
      sampleSize: r.sampleSize,
      method: formatSampleMethod(r.sampleMethod),
      recordIds: r.sampleRecordIds ?? [],
    }));

  const distribution = [...input.recipients];
  if (
    input.distributeToJhsc &&
    !distribution.some((r) => r.isJhsc || r.name === JHSC_RECIPIENT_NAME)
  ) {
    distribution.push({
      name: JHSC_RECIPIENT_NAME,
      email: null,
      isJhsc: true,
    });
  }

  return {
    auditId: input.auditId,
    issueNumber: input.issueNumber,
    objective: input.objective?.trim() || '',
    scope: input.scope?.trim() || '',
    criteria: input.criteria?.trim() || '',
    method: formatMethod(input.auditMethod),
    auditeeTeams: input.auditeeTeams.map((t) => t.name),
    auditeeUsers: input.auditeeUsers.map((u) => `${u.fname} ${u.lname}`.trim()),
    workerRepUsers: input.workerReps.map((u) => `${u.fname} ${u.lname}`.trim()),
    workerRepInvolvement: input.workerRepInvolvement,
    team: input.teamMembers.map((tm) => ({
      name: `${tm.personnel.firstName} ${tm.personnel.lastName}`.trim(),
      role: tm.role.name,
    })),
    conclusionConformity: input.conclusionConformity,
    conclusionEffectiveness: input.conclusionEffectiveness,
    findingsByGrade,
    samples,
    samplingLimitations: input.samplingLimitations,
    distribution,
    followUpSummary: input.followUpSummary,
    followUpNonConformities: input.nonConformities,
  };
}