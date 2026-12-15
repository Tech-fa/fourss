import { AuditSampleMethod } from './entities/audit-checklist-response.entity';
import { AuditMethod } from './entities/audit-instance.entity';
import {
  buildAuditReportData,
  JHSC_RECIPIENT_NAME,
} from './audit-report.builder';

describe('buildAuditReportData (AC-5)', () => {
  it('includes every report section with fixture values', () => {
    const data = buildAuditReportData({
      auditId: 'INT-2026-03/01',
      issueNumber: 1,
      objective: 'Verify training compliance',
      scope: 'Training process',
      criteria: 'ISO 45001 clause 7.2',
      auditMethod: AuditMethod.REMOTE,
      workerRepInvolvement: 'Consulted on plan',
      conclusionConformity: 'Mostly conforming',
      conclusionEffectiveness: 'Effective with minor gaps',
      samplingLimitations: 'One site only',
      followUpSummary: 'Track NC closure',
      distributeToJhsc: true,
      auditeeTeams: [{ name: 'Operations' }],
      auditeeUsers: [{ fname: 'Alex', lname: 'Lee' }],
      workerReps: [{ fname: 'Sam', lname: 'Wu' }],
      teamMembers: [
        {
          personnel: { firstName: 'Lead', lastName: 'Auditor' },
          role: { name: 'Lead' },
        },
      ],
      findings: [
        {
          title: 'Major gap',
          description: 'Missing records',
          objectiveEvidence: 'Log review',
          legalReference: null,
          clause: { code: '7.2', title: 'Competence' },
          grade: { name: 'Major NC', sortOrder: 1 },
        },
        {
          title: 'Minor gap',
          description: 'Late refreshers',
          objectiveEvidence: 'Sample set',
          legalReference: 'OHSA s.25',
          clause: null,
          grade: { name: 'Minor NC', sortOrder: 2 },
        },
        {
          title: 'Positive',
          description: 'Strong onboarding',
          objectiveEvidence: 'Interview notes',
          legalReference: null,
          clause: null,
          grade: { name: 'Positive practice', sortOrder: 4 },
        },
      ],
      responses: [
        {
          questionText: 'Training records reviewed?',
          samplePopulation: 'Training records 2026',
          samplePopulationSize: 312,
          sampleSize: 20,
          sampleMethod: AuditSampleMethod.RANDOM,
          sampleRecordIds: Array.from({ length: 20 }, (_, i) => `TR-${i + 1}`),
        },
      ],
      recipients: [{ name: 'Quality Manager', email: 'qm@example.com', isJhsc: false }],
      nonConformities: [{ name: 'NC-12', status: 'OPEN' }],
    });

    expect(data.objective).toBe('Verify training compliance');
    expect(data.scope).toBe('Training process');
    expect(data.criteria).toBe('ISO 45001 clause 7.2');
    expect(data.method).toBe('remote');
    expect(data.auditeeTeams).toEqual(['Operations']);
    expect(data.auditeeUsers).toEqual(['Alex Lee']);
    expect(data.workerRepUsers).toEqual(['Sam Wu']);
    expect(data.team).toEqual([{ name: 'Lead Auditor', role: 'Lead' }]);
    expect(data.conclusionConformity).toBe('Mostly conforming');
    expect(data.conclusionEffectiveness).toBe('Effective with minor gaps');
    expect(data.findingsByGrade.map((f) => f.gradeName)).toEqual([
      'Major NC',
      'Minor NC',
      'Positive practice',
    ]);
    expect(data.findingsByGrade[0].citation).toContain('7.2');
    expect(data.samples).toHaveLength(1);
    expect(data.samples[0].population).toBe('Training records 2026');
    expect(data.samplingLimitations).toBe('One site only');
    expect(
      data.distribution.some((r) => r.name === JHSC_RECIPIENT_NAME),
    ).toBe(true);
    expect(data.followUpNonConformities).toEqual([
      { name: 'NC-12', status: 'OPEN' },
    ]);
    expect(data.followUpSummary).toBe('Track NC closure');
  });
});