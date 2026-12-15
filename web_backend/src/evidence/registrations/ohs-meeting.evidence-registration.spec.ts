import { EvidenceRecordRegistry } from '../evidence-record.registry';
import { EVIDENCE_RECORD_OHS_MEETING } from '../evidence-record-types';
import { OhsMeetingEvidenceRegistration } from './ohs-meeting.evidence-registration';

describe('OhsMeetingEvidenceRegistration', () => {
  it('registers ohs_meeting and resolves metadata', async () => {
    const registry = new EvidenceRecordRegistry();
    const meetingRepository = {
      findOne: jest.fn(async ({ where }: { where: { id: string } }) => ({
        id: where.id,
        title: 'Annual meeting',
        meetingDate: 1000,
        teamId: 3,
      })),
      find: jest.fn(async () => [{ id: 'a' }, { id: 'b' }]),
    };
    const registration = new OhsMeetingEvidenceRegistration(
      registry,
      meetingRepository as never,
    );
    registration.onModuleInit();
    const def = registry.get(EVIDENCE_RECORD_OHS_MEETING);
    expect(def?.defaultClauses).toEqual([
      'cor:8.2',
      'iso-45001:5.4',
      'iso-45001:7.4.1',
    ]);
    expect(await def?.title('x')).toBe('Annual meeting');
    expect(await def?.date('x')).toBe(1000);
    expect(await def?.teamOf('x')).toBe(3);
    expect(def?.link('x')).toBe('/plan/ohs-meetings/x');
    expect(await def?.listRecordIds()).toEqual(['a', 'b']);
  });
});