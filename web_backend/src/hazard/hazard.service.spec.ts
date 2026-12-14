import { HazardRiskAssessmentLinkService } from './hazard-risk-assessment-link.service';

describe('HazardRiskAssessmentLinkService', () => {
  let linkRepository: {
    delete: jest.Mock;
    save: jest.Mock;
    create: jest.Mock;
    find: jest.Mock;
  };
  let riskAssessmentRepository: { count: jest.Mock };
  let service: HazardRiskAssessmentLinkService;

  beforeEach(() => {
    linkRepository = {
      delete: jest.fn(async () => undefined),
      save: jest.fn(async (rows) => rows),
      create: jest.fn((row) => row),
      find: jest.fn(async () => []),
    };
    riskAssessmentRepository = { count: jest.fn(async () => 1) };
    service = new HazardRiskAssessmentLinkService(
      linkRepository as any,
      riskAssessmentRepository as any,
    );
  });

  it('replaces hazard links when only assessment A remains (AC-11)', async () => {
    await service.syncRiskAssessmentLinks('hazard-1', ['assessment-a']);
    expect(linkRepository.delete).toHaveBeenCalledWith({ hazardId: 'hazard-1' });
    expect(linkRepository.save).toHaveBeenCalledWith([
      expect.objectContaining({
        hazardId: 'hazard-1',
        riskAssessmentId: 'assessment-a',
      }),
    ]);
  });

  it('clears links when assessment sync sends no hazard ids (AC-11)', async () => {
    await service.syncHazardLinks('assessment-b', []);
    expect(linkRepository.delete).toHaveBeenCalledWith({
      riskAssessmentId: 'assessment-b',
    });
    expect(linkRepository.save).not.toHaveBeenCalled();
  });

  it('removes all links for a deleted assessment (AC-11)', async () => {
    await service.removeLinksForAssessment('assessment-a');
    expect(linkRepository.delete).toHaveBeenCalledWith({
      riskAssessmentId: 'assessment-a',
    });
  });
});