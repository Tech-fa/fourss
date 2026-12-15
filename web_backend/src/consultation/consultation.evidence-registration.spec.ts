import { ConsultationEvidenceRegistration } from './consultation.evidence-registration';
import { EvidenceRecordRegistry } from '../evidence/evidence-record.registry';

describe('ConsultationEvidenceRegistration', () => {
  it('registers consultation_record evidence type on init', () => {
    const registry = new EvidenceRecordRegistry();
    const registration = new ConsultationEvidenceRegistration(registry, {
      findOne: async () => ({
        topic: 'Toolbox',
        heldAt: 1,
        teamId: 2,
      }),
    } as any);
    registration.onModuleInit();
    const def = registry.get('consultation_record');
    expect(def?.defaultClauses).toEqual(['iso-45001:5.4', 'cor:8']);
    expect(def?.permissionSubject).toBe('consultation_records');
  });
});