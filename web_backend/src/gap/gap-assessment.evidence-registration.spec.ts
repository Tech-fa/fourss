import { EVIDENCE_RECORD_GAP_ASSESSMENT } from '../evidence/evidence-record-types';
import { GapAssessmentStatus } from './entities/gap-assessment.entity';
import { GapAssessmentEvidenceRegistration } from './gap-assessment.evidence-registration';

describe('GapAssessmentEvidenceRegistration', () => {
  it('registers gap_assessment evidence type with resolvers', async () => {
    const registry = { register: jest.fn() };
    const assessmentRepository = {
      findOne: jest.fn(async ({ where }: { where: { id: string } }) => ({
        id: where.id,
        title: 'Gap title',
        completedAt: 1_700_000_000_000,
        teamId: 7,
        deleted: false,
      })),
      find: jest.fn(async () => [{ id: 'completed-a' }]),
    };
    const service = new GapAssessmentEvidenceRegistration(
      registry as never,
      assessmentRepository as never,
    );
    service.onModuleInit();
    expect(registry.register).toHaveBeenCalledWith(
      expect.objectContaining({
        type: EVIDENCE_RECORD_GAP_ASSESSMENT,
        link: expect.any(Function),
      }),
    );
    const def = registry.register.mock.calls[0][0];
    await expect(def.title('a1')).resolves.toBe('Gap title');
    await expect(def.date('a1')).resolves.toBe(1_700_000_000_000);
    await expect(def.teamOf('a1')).resolves.toBe(7);
    expect(def.link('a1')).toBe('/check/gap-assessments/a1');
    await expect(def.listRecordIds()).resolves.toEqual(['completed-a']);
    expect(assessmentRepository.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          deleted: false,
          status: GapAssessmentStatus.COMPLETED,
        },
      }),
    );
  });
});