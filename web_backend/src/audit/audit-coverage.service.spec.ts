import { BadRequestException } from '@nestjs/common';
import { AuditCoverageService } from './audit-coverage.service';
import {
  AuditFrequencyDecisionKind,
  AuditFrequencySubjectType,
} from './entities/audit-frequency-decision.entity';

describe('AuditCoverageService decisions (AC-5)', () => {
  const program = { id: 'prog-1', deleted: false, startDate: Date.now(), duration: 3 };
  const suggestion = {
    subjectType: 'site' as const,
    siteId: 's1',
    siteName: 'S1',
    processName: null,
    signals: [{ key: 'risk', labelKey: 'x', points: 3, detail: 'd' }],
    score: 5,
    suggestedIntervalMonths: 6,
    currentDecision: null,
  };

  function buildService(overrides?: {
    save?: jest.Mock;
    suggestions?: typeof suggestion;
  }) {
    const decisionRepository = {
      create: jest.fn((row) => row),
      save: overrides?.save ?? jest.fn(async (row) => ({ ...row, id: 'dec-1' })),
      find: jest.fn(async () => []),
    };
    const service = new AuditCoverageService(
      { findOne: jest.fn(async () => program) } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      { findOne: jest.fn(async () => ({ id: 'ver' })) } as never,
      {} as never,
      {} as never,
      decisionRepository as never,
      {} as never,
      { isSiteActiveAt: () => true } as never,
      { forSubject: () => [], list: () => [] } as never,
    );
    jest
      .spyOn(service, 'getFrequencySuggestions')
      .mockResolvedValue({ sites: [overrides?.suggestions ?? suggestion], processes: [] });
    return { service, decisionRepository };
  }

  it('refuses override without a reason', async () => {
    const { service } = buildService();
    await expect(
      service.recordFrequencyDecision(
        'prog-1',
        {
          subjectType: 'site',
          siteId: 's1',
          decision: 'overridden',
          intervalMonths: 12,
        },
        'planner@example.com',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('stores override with reason and snapshot', async () => {
    const { service, decisionRepository } = buildService();
    const result = await service.recordFrequencyDecision(
      'prog-1',
      {
        subjectType: 'site',
        siteId: 's1',
        decision: 'overridden',
        intervalMonths: 12,
        reason: 'Site closes in June',
      },
      'planner@example.com',
    );
    expect(decisionRepository.save).toHaveBeenCalled();
    const saved = decisionRepository.save.mock.calls[0][0];
    expect(saved.suggestedIntervalMonths).toBe(6);
    expect(saved.score).toBe(5);
    expect(saved.reason).toBe('Site closes in June');
    expect(saved.decision).toBe(AuditFrequencyDecisionKind.OVERRIDDEN);
    expect(saved.decidedBy).toBe('planner@example.com');
    expect(result.decision.intervalMonths).toBe(12);
  });

  it('records accept as a new row', async () => {
    const { service, decisionRepository } = buildService();
    await service.recordFrequencyDecision(
      'prog-1',
      { subjectType: 'site', siteId: 's1', decision: 'accepted' },
      'planner@example.com',
    );
    const saved = decisionRepository.save.mock.calls[0][0];
    expect(saved.decision).toBe(AuditFrequencyDecisionKind.ACCEPTED);
    expect(saved.intervalMonths).toBe(6);
    expect(saved.subjectType).toBe(AuditFrequencySubjectType.SITE);
  });
});