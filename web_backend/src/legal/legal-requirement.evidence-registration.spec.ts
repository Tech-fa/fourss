import { EvidenceRecordRegistry } from '../evidence/evidence-record.registry';
import { EVIDENCE_RECORD_LEGAL_REQUIREMENT } from '../evidence/evidence-record-types';
import { LegalRequirementEvidenceRegistration } from './legal-requirement.evidence-registration';

describe('LegalRequirementEvidenceRegistration', () => {
  it('registers legal_requirement on module init', () => {
    const registry = new EvidenceRecordRegistry();
    const requirementRepository = {
      findOne: jest.fn(async () => ({
        id: 'req-1',
        section: 's.1',
        updatedAt: 100,
        teamId: 1,
        instrument: { citation: 'OHSA' },
      })),
    };
    const registration = new LegalRequirementEvidenceRegistration(
      registry,
      requirementRepository as never,
    );
    registration.onModuleInit();
    const def = registry.get(EVIDENCE_RECORD_LEGAL_REQUIREMENT);
    expect(def?.defaultClauses).toEqual(['iso-45001:6.1.3', 'cor:13']);
    expect(def?.link('req-1')).toBe('/plan/legal-register/requirements/req-1');
  });
});