import { BadRequestException, NotFoundException } from '@nestjs/common';
import { RiskService } from './risk.service';
import { riskAssessmentPermission, riskPermission } from '../permissions/permissions';
import { RiskStatus } from './entities/risk.entity';
import { ReviewPeriod } from './entities/risk-setting.entity';
import { computeNextReviewDate, bandForScore } from './score';
import { RiskActivity } from './entities/risk-activity.entity';
import { RiskAssessment } from './entities/risk-assessment.entity';
import { Risk } from './entities/risk.entity';
import { shouldTrackEntity } from '../history/track-changes.decorator';

function buildService(overrides: Partial<Record<string, unknown>> = {}) {
  const riskRepository = {
    findOne: jest.fn(),
    save: jest.fn(async (r: unknown) => r),
    create: jest.fn((v: unknown) => v),
    update: jest.fn(async () => undefined),
    createQueryBuilder: jest.fn(),
    ...(overrides.riskRepository as object),
  };
  if (overrides.riskRepository) {
    Object.assign(riskRepository, overrides.riskRepository);
  }
  const riskAssessmentRepository = {
    findOne: jest.fn(),
    save: jest.fn(async (r: unknown) => r),
    create: jest.fn((v: unknown) => v),
    count: jest.fn(async () => 0),
    createQueryBuilder: jest.fn(),
    ...(overrides.riskAssessmentRepository as object),
  };
  if (overrides.riskAssessmentRepository) {
    Object.assign(riskAssessmentRepository, overrides.riskAssessmentRepository);
  }
  const riskSettingRepository = {
    findOne: jest.fn(),
    save: jest.fn(async (r: unknown) => r),
    ...(overrides.riskSettingRepository as object),
  };
  if (overrides.riskSettingRepository) {
    Object.assign(riskSettingRepository, overrides.riskSettingRepository);
  }
  const permissionService = {
    hasPermissions: jest.fn(),
    usersWithAccess: jest.fn(async () => []),
    ...(overrides.permissionService as object),
  };
  const hazardRiskAssessmentLinkService = {
    syncHazardLinks: jest.fn(),
    removeLinksForAssessment: jest.fn(),
    ...(overrides.hazardRiskAssessmentLinkService as object),
  };
  const sitesService = {
    assertSiteLink: jest.fn(),
    formatSiteRef: jest.fn((site) =>
      site ? { id: site.id, name: site.name, code: site.code ?? null } : null,
    ),
    ...(overrides.sitesService as object),
  };
  const legalService = {
    replaceForRecord: jest.fn(),
    requirementsByRecord: jest.fn(async () => []),
    ...(overrides.legalService as object),
  };
  const riskControlRepository = {
    find: jest.fn(async () => []),
    findOne: jest.fn(),
    create: jest.fn((v) => v),
    save: jest.fn(async (v) => v),
    ...(overrides.riskControlRepository as object),
  };
  const contextService = {
    assertIssueReadable: jest.fn(async () => ({
      id: 'issue-1',
      title: 'Context issue',
      deleted: false,
    })),
    assertPartyReadable: jest.fn(async () => ({
      id: 'party-1',
      name: 'Workers',
      deleted: false,
    })),
    ...(overrides.contextService as object),
  };
  const immediateActionCommonService = {
    getImmediateActions: jest.fn(),
    resolveImmediateActionForNotification: jest.fn(),
    buildImmediateActionNotificationInfo: jest.fn(),
    ...(overrides.immediateActionCommonService as object),
  };
  const service = new RiskService(
    riskSettingRepository as any,
    {} as any,
    (overrides.riskFactorScaleRepository as any) ?? { find: jest.fn() },
    {} as any,
    {} as any,
    {} as any,
    (overrides.activityRepository as any) ?? {
      findOne: jest.fn(),
      save: jest.fn(),
    },
    {} as any,
    riskAssessmentRepository as any,
    riskRepository as any,
    {} as any,
    (overrides.rpnRepository as any) ?? {
      create: jest.fn((v) => v),
      save: jest.fn(async (v) => v),
    },
    riskControlRepository as any,
    {} as any,
    {} as any,
    {} as any,
    {} as any,
    {} as any,
    {} as any,
    immediateActionCommonService as any,
    hazardRiskAssessmentLinkService as any,
    permissionService as any,
    { register: jest.fn(), get: jest.fn(), require: jest.fn() } as any,
    sitesService as any,
    { applyRules: jest.fn() } as any,
    { register: jest.fn(), get: jest.fn() } as any,
    legalService as any,
    contextService as any,
    { listAssessmentInputSignals: jest.fn(async () => []) } as any,
  );
  return {
    service,
    riskRepository,
    riskAssessmentRepository,
    riskSettingRepository,
    permissionService,
    hazardRiskAssessmentLinkService,
    immediateActionCommonService,
    sitesService,
    contextService,
  };
}

describe('RiskService.assignRpn', () => {
  const user = { id: 'u1', teamIds: [1] } as any;
  let service: RiskService;
  let riskRepository: { findOne: jest.Mock; save: jest.Mock };
  let riskFactorScaleRepository: { find: jest.Mock };
  let rpnRepository: { create: jest.Mock; save: jest.Mock };

  beforeEach(() => {
    riskRepository = {
      findOne: jest.fn(),
      save: jest.fn(async (r) => r),
    };
    riskFactorScaleRepository = { find: jest.fn() };
    rpnRepository = {
      create: jest.fn((v) => v),
      save: jest.fn(async (v) => v),
    };
    service = buildService({
      riskRepository,
      riskFactorScaleRepository,
      rpnRepository,
    }).service;
  });

  const baseRisk = () => ({
    id: 'risk-1',
    status: RiskStatus.OPEN,
    riskAssessmentId: 'ra-1',
    riskAssessment: {
      riskSetting: {
        riskFactorScales: [
          { riskFactorId: 'f1', weight: 1 },
          { riskFactorId: 'f2', weight: 1.5 },
        ],
      },
    },
    inherentRpn: null,
    currentRpn: null,
    residualRpn: null,
    exposedJobRoles: [],
    controls: [],
    riskAssessment: {
      teamId: 1,
      riskSetting: {
        operationThreshold: 10,
        riskFactorScales: [
          { riskFactorId: 'f1', weight: 1, riskFactor: { title: 'L' } },
          { riskFactorId: 'f2', weight: 1, riskFactor: { title: 'S' } },
        ],
        riskRanges: [
          {
            min: 1,
            max: 25,
            range: { title: 'Low', colour: '#0f0' },
          },
        ],
      },
    },
  });

  it('stores initial alias as current (AC-4)', async () => {
    const risk = baseRisk();
    riskRepository.findOne
      .mockResolvedValueOnce(risk)
      .mockResolvedValueOnce({
        ...risk,
        currentRpn: { id: 'rpn-c', score: 16, scaleIds: ['s1', 's2'] },
      });
    riskFactorScaleRepository.find.mockResolvedValue([
      { id: 's1', factorId: 'f1', scale: 4, scaleName: 'Likely', factor: { id: 'f1' } },
      { id: 's2', factorId: 'f2', scale: 4, scaleName: 'Major', factor: { id: 'f2' } },
    ]);
    await service.assignRpn(
      'ra-1',
      'risk-1',
      { type: 'initial', scaleIds: ['s1', 's2'] },
      user,
    );
    expect(risk.currentRpnId).toBeDefined();
  });

  it('returns scoreWarnings when current exceeds inherent (AC-5)', async () => {
    const risk = baseRisk();
    risk.inherentRpn = { id: 'i', score: 12, scaleIds: ['s1', 's2'] } as any;
    risk.currentRpn = { id: 'c', score: 16, scaleIds: ['s1', 's2'] } as any;
    riskFactorScaleRepository.find.mockResolvedValue([
      { id: 's1', factorId: 'f1', scale: 4, scaleName: 'A', factor: { id: 'f1' } },
      { id: 's2', factorId: 'f2', scale: 4, scaleName: 'B', factor: { id: 'f2' } },
    ]);
    riskRepository.findOne.mockResolvedValue({ ...risk });
    const result = await service.assignRpn(
      'ra-1',
      'risk-1',
      { type: 'current', scaleIds: ['s1', 's2'] },
      user,
    );
    expect(result.scoreWarnings).toContain('current_above_inherent');
  });

  it('refuses wrong scale count (RISK_037)', async () => {
    riskRepository.findOne.mockResolvedValue(baseRisk());
    await expect(
      service.assignRpn('ra-1', 'risk-1', { type: 'initial', scaleIds: ['s1'] }, user),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('refuses duplicate factor scales (RISK_039)', async () => {
    riskRepository.findOne.mockResolvedValue(baseRisk());
    riskFactorScaleRepository.find.mockResolvedValue([
      { id: 's1', factorId: 'f1', scale: 2, factor: { id: 'f1' } },
      { id: 's2', factorId: 'f1', scale: 3, factor: { id: 'f1' } },
    ]);
    await expect(
      service.assignRpn(
        'ra-1',
        'risk-1',
        { type: 'initial', scaleIds: ['s1', 's2'] },
        user,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('refuses monitored risk (RISK_036 / AC-10)', async () => {
    riskRepository.findOne.mockResolvedValue({
      ...baseRisk(),
      status: RiskStatus.MONITORED,
    });
    await expect(
      service.assignRpn(
        'ra-1',
        'risk-1',
        { type: 'initial', scaleIds: ['s1', 's2'] },
        user,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('allows scoring after reopen (AC-10)', async () => {
    riskRepository.findOne.mockResolvedValue({
      ...baseRisk(),
      status: RiskStatus.OPEN,
    });
    riskFactorScaleRepository.find.mockResolvedValue([
      { id: 's1', factorId: 'f1', scale: 4, factor: { id: 'f1' } },
      { id: 's2', factorId: 'f2', scale: 3, factor: { id: 'f2' } },
    ]);
    await expect(
      service.assignRpn(
        'ra-1',
        'risk-1',
        { type: 'residual', scaleIds: ['s1', 's2'] },
        user,
      ),
    ).resolves.toBeDefined();
  });
});

describe('RiskService team scoping (AC-7)', () => {
  it('rejects assessment detail outside accessible teams', async () => {
    const { service, riskAssessmentRepository } = buildService();
    riskAssessmentRepository.findOne.mockResolvedValue({
      id: 'ra-2',
      teamId: 2,
      deleted: false,
    });
    await expect(
      service.findRiskAssessment('ra-2', { id: 'u1', teamIds: [1] } as any),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('scopes list query to accessible teams', async () => {
    const getMany = jest.fn(async () => []);
    const getCount = jest.fn(async () => 0);
    const andWhere = jest.fn(() => qb);
    const orderBy = jest.fn(() => qb);
    const qb: any = {
      leftJoinAndSelect: () => qb,
      where: () => qb,
      andWhere,
      orderBy,
      skip: () => qb,
      take: () => qb,
      getMany,
      getCount,
    };
    const { service, riskAssessmentRepository } = buildService({
      riskAssessmentRepository: { createQueryBuilder: jest.fn(() => qb) },
    });
    await service.findAllRiskAssessments(
      { id: 'u1', teamIds: [1, 3] } as any,
      { page: 1, perPage: 10 },
      {},
    );
    expect(andWhere).toHaveBeenCalledWith(
      'a.team_id IN (:...teamIds)',
      { teamIds: [1, 3] },
    );
    expect(orderBy).toHaveBeenCalledWith('a.createdAt', 'DESC');
  });

  it('scopes list by organizationUnit query alias (team)', async () => {
    const getMany = jest.fn(async () => []);
    const getCount = jest.fn(async () => 0);
    const andWhere = jest.fn(() => qb);
    const qb: any = {
      leftJoinAndSelect: () => qb,
      where: () => qb,
      andWhere,
      orderBy: () => qb,
      skip: () => qb,
      take: () => qb,
      getMany,
      getCount,
    };
    const { service, riskAssessmentRepository } = buildService({
      riskAssessmentRepository: { createQueryBuilder: jest.fn(() => qb) },
    });
    await service.findAllRiskAssessments(
      { id: 'u1', teamIds: [1, 3] } as any,
      { page: 1, perPage: 10 },
      { organizationUnit: 2 },
    );
    expect(andWhere).toHaveBeenCalledWith('a.team_id = :teamId', {
      teamId: 2,
    });
  });

  it('filters assessments by siteId', async () => {
    const getMany = jest.fn(async () => [
      {
        id: 'a1',
        site: { id: 's1', name: 'Site', code: null, deleted: false },
        siteArea: null,
      },
    ]);
    const getCount = jest.fn(async () => 1);
    const andWhere = jest.fn(() => qb);
    const qb: any = {
      leftJoinAndSelect: () => qb,
      where: () => qb,
      andWhere,
      orderBy: () => qb,
      skip: () => qb,
      take: () => qb,
      getMany,
      getCount,
    };
    const { service } = buildService({
      riskAssessmentRepository: { createQueryBuilder: jest.fn(() => qb) },
    });
    const result = await service.findAllRiskAssessments(
      { id: 'u1', teamIds: [1] } as any,
      { page: 1, perPage: 10 },
      { siteId: 's1' },
    );
    expect(andWhere).toHaveBeenCalledWith('a.site_id = :siteId', {
      siteId: 's1',
    });
    expect(result.data[0]).toMatchObject({
      site: { id: 's1', name: 'Site', code: null },
    });
  });
});

describe('RiskService matrix locks (AC-4)', () => {
  it('refuses setting delete when in use', async () => {
    const { service, riskSettingRepository, riskAssessmentRepository } =
      buildService();
    riskSettingRepository.findOne.mockResolvedValue({
      id: 's-1',
      deleted: false,
      riskFactorScales: [],
      riskRanges: [],
      teams: [],
    });
    riskAssessmentRepository.count.mockResolvedValue(1);
    await expect(service.removeSetting('s-1')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('allows unused setting delete', async () => {
    const { service, riskSettingRepository, riskAssessmentRepository } =
      buildService();
    riskSettingRepository.findOne.mockResolvedValue({
      id: 's-1',
      deleted: false,
      riskFactorScales: [],
      riskRanges: [],
      teams: [],
    });
    riskAssessmentRepository.count.mockResolvedValue(0);
    riskSettingRepository.save.mockResolvedValue({ id: 's-1' });
    await expect(service.removeSetting('s-1')).resolves.toBeUndefined();
  });
});

describe('RiskService review dates (AC-12)', () => {
  it('sets quarterly next review from assessment date', () => {
    const assessmentDate = Date.UTC(2027, 0, 15);
    expect(
      computeNextReviewDate(assessmentDate, ReviewPeriod.QUARTERLY),
    ).toBe(Date.UTC(2027, 3, 15));
  });
});

describe('RiskService band lookup (AC-5)', () => {
  it('marks threshold at band edge', () => {
    const bands = [
      { min: 1, max: 9, title: 'Low', colour: '#0f0' },
      { min: 10, max: 16, title: 'Medium', colour: '#ff0' },
    ];
    const result = bandForScore(10, bands, 10);
    expect(result.band?.title).toBe('Medium');
    expect(result.aboveThreshold).toBe(true);
  });
});

describe('RiskService assessment links (AC-11)', () => {
  it('unlinks hazards when assessment is removed', async () => {
    const { service, riskAssessmentRepository, hazardRiskAssessmentLinkService } =
      buildService();
    riskAssessmentRepository.findOne.mockResolvedValue({
      id: 'ra-1',
      teamId: 1,
      deleted: false,
    });
    await service.removeRiskAssessment('ra-1', { id: 'u1', teamIds: [1] } as any);
    expect(
      hazardRiskAssessmentLinkService.removeLinksForAssessment,
    ).toHaveBeenCalledWith('ra-1');
  });
});

describe('RiskService context links (AC-6)', () => {
  const user = { id: 'u1', teamIds: [1] } as any;

  it('returns issue and interestedParty with name on detail', async () => {
    const { service, riskAssessmentRepository } = buildService();
    riskAssessmentRepository.findOne.mockResolvedValue({
      id: 'ra-1',
      teamId: 1,
      deleted: false,
      issue: { id: 'issue-1', title: 'Supply risk', deleted: false },
      interestedParty: { id: 'party-1', name: 'Workers', deleted: false },
      site: null,
      siteArea: null,
    });
    const row = await service.findRiskAssessment('ra-1', user);
    expect((row as any).issue).toEqual({ id: 'issue-1', name: 'Supply risk' });
    expect((row as any).interestedParty).toEqual({
      id: 'party-1',
      name: 'Workers',
    });
  });

  it('refuses issue from another team', async () => {
    const { service, riskAssessmentRepository, contextService } = buildService();
    riskAssessmentRepository.findOne.mockResolvedValue({
      id: 'ra-1',
      teamId: 1,
      deleted: false,
      activityId: 'act-1',
      riskSettingId: 'set-1',
      hazardLinks: [],
      site: null,
      siteArea: null,
    });
    riskAssessmentRepository.createQueryBuilder = jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getOne: jest.fn(async () => null),
    }));
    contextService.assertIssueReadable.mockRejectedValue(
      new BadRequestException(),
    );
    jest
      .spyOn(service as any, 'findRiskAssessment')
      .mockResolvedValue({ id: 'ra-1', teamId: 1 });
    jest.spyOn(service as any, 'assertTeamPermission').mockResolvedValue(undefined);
    jest.spyOn(service as any, 'findOneSetting').mockResolvedValue({
      review: { period: ReviewPeriod.YEAR, count: 1 },
    });
    jest.spyOn(service as any, 'resolveRiskTypeReference').mockResolvedValue(null);
    await expect(
      service.updateRiskAssessment(
        'ra-1',
        {
          name: 'RA',
          activity: { id: 'act-1' },
          riskSetting: { id: 'set-1' },
          teamId: 1,
          assessmentDate: Date.UTC(2026, 0, 1),
          issueId: 'issue-other-team',
        } as any,
        user,
      ),
    ).rejects.toThrow(BadRequestException);
  });
});

describe('RiskService notifications (AC-13)', () => {
  it('notifies team for new assessments', async () => {
    const teamUser = {
      id: 'tm-1',
      email: 'team@example.com',
      fname: 'T',
      lname: 'M',
    };
    const { service, riskAssessmentRepository, permissionService } =
      buildService();
    riskAssessmentRepository.findOne.mockResolvedValue({
      id: 'ra-1',
      teamId: 3,
      createdBy: { id: 'u2', email: 'u2@example.com', fname: 'U', lname: '2' },
    });
    permissionService.usersWithAccess.mockResolvedValue([teamUser]);
    const info = await service.getNotificationInfo({
      entityId: 'ra-1',
      clientId: '',
      subject: riskAssessmentPermission.subject,
      method: 'createRiskAssessment',
      userId: 'u1',
    });
    expect(info.skip).toBe(false);
    expect(info.recipients.some((r) => r.user.id === 'tm-1')).toBe(true);
  });

  it('routes risk notifications to assessment risk path', async () => {
    const { service, riskRepository, permissionService } = buildService();
    riskRepository.findOne.mockResolvedValue({
      id: 'risk-9',
      riskAssessmentId: 'ra-9',
      status: RiskStatus.OPEN,
      riskAssessment: { id: 'ra-9', teamId: 1 },
      createdBy: { id: 'u2', email: 'u2@example.com', fname: 'U', lname: '2' },
    });
    permissionService.usersWithAccess.mockResolvedValue([]);
    const info = await service.getNotificationInfo({
      entityId: 'risk-9',
      clientId: '',
      subject: riskPermission.subject,
      method: 'createRisk',
      userId: 'u1',
    });
    expect(info.route).toBe('ra-9/risks/risk-9');
  });
});

describe('Risk entity history metadata (AC-13)', () => {
  it('tracks changes on core entities', () => {
    expect(shouldTrackEntity(RiskAssessment)).toBe(true);
    expect(shouldTrackEntity(Risk)).toBe(true);
    expect(shouldTrackEntity(RiskActivity)).toBe(true);
  });
});