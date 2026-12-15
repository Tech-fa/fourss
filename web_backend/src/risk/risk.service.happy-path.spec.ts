import { RiskService } from './risk.service';
import { ReviewPeriod } from './entities/risk-setting.entity';
import { RiskStatus } from './entities/risk.entity';
import {
  riskAssessmentPermission,
  riskOperationalControlPermission,
  riskPermission,
  riskTypesPermission,
} from '../permissions/permissions';

const user = { id: 'u1', teamIds: [1] } as any;

function chainQb(result: { getOne?: unknown; getMany?: unknown; getCount?: number } = {}) {
  const qb: any = {
    where: jest.fn(() => qb),
    andWhere: jest.fn(() => qb),
    innerJoin: jest.fn(() => qb),
    leftJoinAndSelect: jest.fn(() => qb),
    orderBy: jest.fn(() => qb),
    skip: jest.fn(() => qb),
    take: jest.fn(() => qb),
    getOne: jest.fn(async () => result.getOne ?? null),
    getMany: jest.fn(async () => result.getMany ?? []),
    getCount: jest.fn(async () => result.getCount ?? 0),
  };
  return qb;
}

function buildHappyService() {
  const riskSettingTeamRepo = { create: jest.fn((v) => v) };
  const riskSettingRepository: any = {
    find: jest.fn(async () => [
      {
        id: 's-global',
        deleted: false,
        teams: [],
        riskFactorScales: [],
        riskRanges: [],
      },
      {
        id: 's-team',
        deleted: false,
        teams: [{ teamId: 1 }],
        riskFactorScales: [],
        riskRanges: [],
      },
    ]),
    findOne: jest.fn(),
    save: jest.fn(async (v) => v),
    create: jest.fn((v) => v),
    createQueryBuilder: jest.fn(() => chainQb()),
    manager: { getRepository: () => riskSettingTeamRepo },
  };
  const factorRepository: any = {
    find: jest.fn(async () => [{ id: 'f1', title: 'L', scales: [], deleted: false }]),
    findOne: jest.fn(async () => ({
      id: 'f1',
      title: 'Likelihood',
      deleted: false,
      scales: [],
    })),
    save: jest.fn(async (v) => v),
    create: jest.fn((v) => v),
  };
  const riskFactorScaleRepository: any = {
    find: jest.fn(async () => [
      { id: 'sc1', factorId: 'f1', scale: 4, factor: { id: 'f1' } },
      { id: 'sc2', factorId: 'f2', scale: 3, factor: { id: 'f2' } },
    ]),
    create: jest.fn((v) => v),
    save: jest.fn(async (v) => v),
  };
  const riskSettingFactorScaleRepository: any = {
    create: jest.fn((v) => v),
    count: jest.fn(async () => 0),
  };
  const rangeRepository: any = {
    find: jest.fn(async () => [{ id: 'r1', title: 'Low', colour: '#0f0', deleted: false }]),
    findOne: jest.fn(async () => ({
      id: 'r1',
      title: 'Low',
      colour: '#0f0',
      deleted: false,
    })),
    save: jest.fn(async (v) => v),
    create: jest.fn((v) => v),
  };
  const riskRangeScaleRepository: any = {
    create: jest.fn((v) => v),
    count: jest.fn(async () => 0),
  };
  const activityRepository: any = {
    find: jest.fn(async () => [
      { id: 'act-1', name: 'Ops', deleted: false, teams: [{ teamId: 1 }] },
    ]),
    findOne: jest.fn(async () => ({
      id: 'act-1',
      name: 'Ops',
      deleted: false,
      teams: [],
    })),
    save: jest.fn(async (v) => v),
    create: jest.fn((v) => v),
    count: jest.fn(async () => 0),
  };
  const riskActivityTeamRepository: any = { create: jest.fn((v) => v) };
  const assessmentRow = {
    id: 'ra-1',
    name: 'Q1',
    teamId: 1,
    deleted: false,
    activityId: 'act-1',
    riskSettingId: 's1',
    assessmentDate: Date.UTC(2027, 0, 15),
    activity: { id: 'act-1', name: 'Ops' },
    riskSetting: {
      id: 's1',
      review: ReviewPeriod.QUARTERLY,
      riskFactorScales: [
        { riskFactorId: 'f1', weight: 1 },
        { riskFactorId: 'f2', weight: 1.5 },
      ],
    },
    riskType: null,
    hazardLinks: [],
  };
  const riskAssessmentRepository: any = {
    findOne: jest.fn(async (opts: any) => {
      const id = opts?.where?.id;
      if (id === 'ra-1' || id === assessmentRow.id) return { ...assessmentRow };
      return null;
    }),
    save: jest.fn(async (v) => ({ ...assessmentRow, ...v })),
    create: jest.fn((v) => v),
    count: jest.fn(async () => 0),
    createQueryBuilder: jest.fn(() => chainQb()),
    update: jest.fn(async () => undefined),
  };
  let lastSavedRisk: Record<string, unknown> | null = null;
  const defaultRiskRow = (id: string, overrides: Record<string, unknown> = {}) => ({
    id,
    name: 'Slip',
    status: RiskStatus.OPEN,
    riskAssessmentId: 'ra-1',
    riskAssessment: {
      teamId: 1,
      id: 'ra-1',
      riskSetting: {
        operationThreshold: 10,
        riskFactorScales: [
          { riskFactorId: 'f1', weight: 1, riskFactor: { title: 'L' } },
          { riskFactorId: 'f2', weight: 1.5, riskFactor: { title: 'S' } },
        ],
        riskRanges: [
          { min: 1, max: 100, range: { title: 'Low', colour: '#0f0' } },
        ],
      },
    },
    inherentRpn: null,
    currentRpn: null,
    residualRpn: null,
    exposedJobRoles: [],
    deleted: false,
    causes: ['wet'],
    effects: ['fall'],
    createdBy: { id: 'u2', email: 'a@b.com', fname: 'A', lname: 'B' },
    immediateActions: [],
    ...overrides,
  });
  const riskRepository: any = {
    findOne: jest.fn(async (opts: any) => {
      const id = opts?.where?.id;
      if (id && opts?.where?.deleted !== true) {
        if (lastSavedRisk?.id === id) {
          return defaultRiskRow(id, lastSavedRisk);
        }
        return defaultRiskRow(id);
      }
      return null;
    }),
    save: jest.fn(async (v) => {
      lastSavedRisk = v;
      return v;
    }),
    create: jest.fn((v) => v),
    createQueryBuilder: jest.fn(() => chainQb({ getCount: 0, getMany: [] })),
    update: jest.fn(async () => undefined),
  };
  const riskTypeRepository: any = {
    find: jest.fn(async () => [{ id: 'rt1', title: 'Safety', deleted: false }]),
    findOne: jest.fn(async () => ({ id: 'rt1', title: 'Safety', deleted: false })),
    save: jest.fn(async (v) => v),
    create: jest.fn((v) => v),
    createQueryBuilder: jest.fn(() => chainQb()),
  };
  const rpnRepository: any = {
    create: jest.fn((v) => v),
    save: jest.fn(async (v) => v),
  };
  const immediateActionCommonService: any = {
    getImmediateActions: jest.fn(async () => [{ id: 'ia-1' }]),
    findOneImmediateAction: jest.fn(async () => ({ id: 'ia-1' })),
    createImmediateAction: jest.fn(async () => ({ id: 'ia-new' })),
    updateImmediateAction: jest.fn(async () => undefined),
    deleteImmediateAction: jest.fn(async () => undefined),
    createImmediateActionEvidence: jest.fn(async () => ({ id: 'ev-1' })),
    deleteImmediateActionEvidence: jest.fn(async () => undefined),
    createImmediateActionComment: jest.fn(async () => ({ id: 'c-1' })),
    deleteImmediateActionComment: jest.fn(async () => undefined),
    resolveImmediateActionForNotification: jest.fn(async () => ({
      id: 'ia-1',
      risk: { id: 'risk-1', riskAssessment: { id: 'ra-1' } },
    })),
    buildImmediateActionNotificationInfo: jest.fn(async () => ({
      skip: false,
      route: 'ra-1/risks/risk-1',
      recipients: [],
    })),
  };
  const hazardRiskAssessmentLinkService: any = {
    syncHazardLinks: jest.fn(),
    removeLinksForAssessment: jest.fn(),
  };
  const permissionService: any = {
    hasPermissions: jest.fn(async () => ({
      hasPermission: true,
      teamIds: [1],
    })),
    usersWithAccess: jest.fn(async () => [
      { id: 'u3', email: 'c@d.com', fname: 'C', lname: 'D' },
    ]),
  };
  const sitesService: any = {
    assertSiteLink: jest.fn(),
    formatSiteRef: jest.fn((site: { id: string; name: string; code?: string | null } | null) =>
      site ? { id: site.id, name: site.name, code: site.code ?? null } : null,
    ),
  };

  const riskControlRepository: any = {
    find: jest.fn(async () => []),
    findOne: jest.fn(),
    create: jest.fn((v) => v),
    save: jest.fn(async (v) => v),
  };
  const legalService: any = {
    replaceForRecord: jest.fn(),
    requirementsByRecord: jest.fn(async () => []),
  };
  const contextService: any = {
    assertIssueReadable: jest.fn(async () => ({
      id: 'issue-1',
      title: 'Issue',
      deleted: false,
    })),
    assertPartyReadable: jest.fn(async () => ({
      id: 'party-1',
      name: 'Workers',
      deleted: false,
    })),
  };

  const service = new RiskService(
    riskSettingRepository,
    factorRepository,
    riskFactorScaleRepository,
    riskSettingFactorScaleRepository,
    rangeRepository,
    riskRangeScaleRepository,
    activityRepository,
    riskActivityTeamRepository,
    riskAssessmentRepository,
    riskRepository,
    riskTypeRepository,
    rpnRepository,
    riskControlRepository,
    {},
    {},
    {},
    {},
    {},
    {},
    immediateActionCommonService,
    hazardRiskAssessmentLinkService,
    permissionService,
    { register: jest.fn(), get: jest.fn(), require: jest.fn() },
    sitesService,
    { applyRules: jest.fn() },
    { register: jest.fn(), get: jest.fn() },
    legalService,
    contextService,
    { listAssessmentInputSignals: jest.fn(async () => []) },
  );

  return {
    service,
    riskSettingRepository,
    factorRepository,
    rangeRepository,
    activityRepository,
    riskAssessmentRepository,
    riskRepository,
    riskTypeRepository,
    immediateActionCommonService,
    hazardRiskAssessmentLinkService,
    permissionService,
  };
}

describe('RiskService happy paths', () => {
  it('lists and views settings', async () => {
    const { service, riskSettingRepository } = buildHappyService();
    const all = await service.findAllSettings();
    expect(all.length).toBeGreaterThan(0);
    const scoped = await service.findAllSettings(1);
    expect(scoped.some((s) => s.id === 's-team')).toBe(true);
    riskSettingRepository.findOne.mockResolvedValueOnce({
      id: 's1',
      title: 'Matrix',
      review: ReviewPeriod.YEARLY,
      operationThreshold: 10,
      deleted: false,
      riskFactorScales: [{ riskFactorId: 'f1', weight: 1, riskFactor: { id: 'f1' } }],
      riskRanges: [
        {
          id: 'rs1',
          rangeId: 'r1',
          min: 1,
          max: 4,
          range: { id: 'r1', title: 'Low', colour: '#0f0' },
        },
      ],
      teams: [{ teamId: 1 }],
    });
    const dto = await service.viewSetting('s1');
    expect(dto.title).toBe('Matrix');
    expect(dto.teams?.[0].id).toBe(1);
  });

  it('creates and updates settings, factors, ranges, activities', async () => {
    const {
      service,
      riskSettingRepository,
      factorRepository,
      rangeRepository,
      activityRepository,
    } = buildHappyService();
    const setting = await service.createSetting({
      title: 'New matrix',
      review: ReviewPeriod.YEARLY,
      operationThreshold: 10,
      riskFactorScales: [{ id: 'f1', factor: { weight: 1 } }],
      riskRanges: [
        {
          range: { id: 'r1', title: 'Low', colour: '#0f0' },
          min: 1,
          max: 4,
        },
      ],
      teams: [{ id: 1 }],
    } as any);
    expect(setting.title).toBe('New matrix');

    riskSettingRepository.findOne.mockResolvedValue({
      id: 's1',
      deleted: false,
      riskFactorScales: [],
      riskRanges: [],
      teams: [],
    });
    await service.updateSetting('s1', {
      title: 'Updated',
      review: ReviewPeriod.QUARTERLY,
      operationThreshold: 12,
      riskFactorScales: [{ id: 'f1', factor: { weight: 1 } }],
      riskRanges: [
        {
          range: { id: 'r1', title: 'Low', colour: '#0f0' },
          min: 1,
          max: 9,
        },
      ],
    } as any);

    const factor = await service.createFactor(
      { title: 'Severity', scales: [{ scale: 1, scaleName: 'Low' }] },
      user,
    );
    expect(factor.title).toBe('Severity');
    await service.updateFactor(
      'f1',
      { title: 'Severity', scales: [{ scale: 2, scaleName: 'Med' }] },
      user,
    );
    expect(factorRepository.save).toHaveBeenCalled();
    await service.findAllFactors();
    await service.findFactor('f1');
    await service.removeFactorSoft('f1');

    const range = await service.createRange({ title: 'High', colour: '#f00' });
    expect(range.title).toBe('High');
    await service.updateRange('r1', { title: 'Low', colour: '#0f0' });
    await service.findAllRanges();
    await service.findRange('r1');
    await service.removeRangeSoft('r1');

    activityRepository.findOne.mockImplementation(async (opts: any) => {
      if (opts?.where?.name && !opts?.where?.id) return null;
      if (opts?.where?.id) {
        return {
          id: opts.where.id,
          name: 'Warehouse',
          deleted: false,
          teams: [{ teamId: 1 }],
        };
      }
      return null;
    });
    const activity = await service.createActivity(
      { name: 'Warehouse', teams: [{ id: 1 }] },
      user,
    );
    expect(activity.name).toBe('Warehouse');
    await service.findAllActivities(1);
    await service.findActivity('act-1');
    expect(rangeRepository.save).toHaveBeenCalled();
  });

  it('manages assessments and risks', async () => {
    const {
      service,
      riskSettingRepository,
      riskAssessmentRepository,
      riskRepository,
      hazardRiskAssessmentLinkService,
    } = buildHappyService();
    await service.findAllRiskAssessments(user, { page: 1, perPage: 10 }, {});
    const assessment = await service.findRiskAssessment('ra-1', user);
    expect(assessment.id).toBe('ra-1');

    riskSettingRepository.findOne.mockResolvedValue({
      id: 's1',
      deleted: false,
      review: ReviewPeriod.QUARTERLY,
      riskFactorScales: [],
      riskRanges: [],
      teams: [],
    });
    riskAssessmentRepository.findOne.mockImplementation(async (opts: any) => {
      if (opts?.where?.deleted === false || opts?.where?.id) {
        return {
          id: 'ra-1',
          name: 'Q1',
          teamId: 1,
          deleted: false,
          activityId: 'act-1',
          riskSettingId: 's1',
          assessmentDate: Date.UTC(2027, 0, 15),
          activity: { id: 'act-1', name: 'Ops' },
          riskSetting: { id: 's1', review: ReviewPeriod.QUARTERLY },
          hazardLinks: [],
        };
      }
      return null;
    });

    const created = await service.createRiskAssessment(
      {
        name: 'Annual',
        activity: { id: 'act-1' },
        riskSetting: { id: 's1' },
        teamId: 1,
        siteId: 'site-1',
        assessmentDate: Date.UTC(2027, 0, 15),
        hazardIds: ['h1'],
      } as any,
      user,
    );
    expect(created.id).toBe('ra-1');
    expect(hazardRiskAssessmentLinkService.syncHazardLinks).toHaveBeenCalled();

    await service.updateRiskAssessment(
      'ra-1',
      {
        name: 'Annual v2',
        activity: { id: 'act-1' },
        riskSetting: { id: 's1' },
        teamId: 1,
        siteId: 'site-1',
        assessmentDate: Date.UTC(2027, 1, 1),
      } as any,
      user,
    );

    await service.findAllRisks(user, 'ra-1', { page: 1, perPage: 10 }, {});
    const risk = await service.createRisk(
      'ra-1',
      {
        name: 'Fire',
        causes: ['spark'],
        effects: ['burn'],
        exposedGroups: ['workers'],
      },
      user,
    );
    expect(risk.name).toBe('Fire');
    await service.updateRisk(
      'ra-1',
      risk.id,
      {
        name: 'Fire',
        causes: ['spark'],
        effects: ['smoke'],
        exposedGroups: ['workers'],
      },
      user,
    );
    await service.findRisk(risk.id, user);
    await service.updateRiskStatus(risk.id, RiskStatus.MONITORED, user);
    await service.removeRisk(risk.id, user);
    await service.removeRiskAssessment('ra-1', user);
    expect(hazardRiskAssessmentLinkService.removeLinksForAssessment).toHaveBeenCalled();
  });

  it('scores initial and residual RPN', async () => {
    const { service, riskRepository } = buildHappyService();
    riskRepository.findOne.mockResolvedValue({
      id: 'risk-1',
      status: RiskStatus.OPEN,
      riskAssessmentId: 'ra-1',
      currentRpn: null,
      inherentRpn: null,
      residualRpn: null,
      exposedJobRoles: [],
      riskAssessment: {
        teamId: 1,
        riskSetting: {
          operationThreshold: 10,
          riskFactorScales: [
            { riskFactorId: 'f1', weight: 1, riskFactor: { title: 'L' } },
            { riskFactorId: 'f2', weight: 1.5, riskFactor: { title: 'S' } },
          ],
          riskRanges: [
            { min: 1, max: 100, range: { title: 'Low', colour: '#0f0' } },
          ],
        },
      },
    });
    const scored = await service.assignRpn(
      'ra-1',
      'risk-1',
      { type: 'initial', scaleIds: ['sc1', 'sc2'] },
      user,
    );
    expect(scored).toBeDefined();
  });

  it('manages risk types and immediate actions', async () => {
    const { service, riskTypeRepository, immediateActionCommonService } =
      buildHappyService();
    const types = await service.findAllRiskTypes(user, {});
    expect(types[0].name).toBe('Safety');
    await service.findOneRiskType('rt1', user);
    const created = await service.createRiskType({ name: 'Env' }, user);
    expect(created.id).toBeDefined();
    await service.updateRiskType('rt1', { name: 'Safety 2' }, user);
    await service.deleteRiskType('rt1', user);
    expect(riskTypeRepository.save).toHaveBeenCalled();

    await service.findAllRiskImmediateActions('risk-1', user, {});
    await service.findRiskImmediateAction('ia-1', user);
    await service.createRiskImmediateAction(
      'risk-1',
      { description: 'Fix', assigned_to_id: 'u2' },
      user,
    );
    await service.updateRiskImmediateAction('ia-1', { description: 'Fix 2' }, user);
    await service.updateRiskImmediateActionStatus(
      'ia-1',
      { status: 'verified' } as any,
      user,
    );
    await service.removeRiskImmediateAction('ia-1', user);
    await service.createRiskImmediateActionEvidence('ia-1', {} as any, user);
    await service.removeRiskImmediateActionEvidence('ev-1', user);
    await service.createRiskImmediateActionComment('ia-1', 'note', user);
    await service.removeRiskImmediateActionComment('c-1', user);
    expect(immediateActionCommonService.createImmediateAction).toHaveBeenCalled();
  });

  it('builds notification routes', async () => {
    const { service, permissionService } = buildHappyService();
    const assessmentInfo = await service.getNotificationInfo({
      entityId: 'ra-1',
      clientId: '',
      subject: riskAssessmentPermission.subject,
      method: 'createRiskAssessment',
      userId: 'u1',
    });
    expect(assessmentInfo.skip).toBe(false);
    const riskInfo = await service.getNotificationInfo({
      entityId: 'risk-1',
      clientId: '',
      subject: riskPermission.subject,
      method: 'createRisk',
      userId: 'u1',
    });
    expect(riskInfo.route).toContain('risks');
    const actionInfo = await service.getNotificationInfo({
      entityId: 'ia-1',
      clientId: '',
      subject: riskOperationalControlPermission.subject,
      method: 'createRiskImmediateAction',
      userId: 'u1',
    });
    expect(actionInfo.skip).toBe(false);
    const typeInfo = await service.getNotificationInfo({
      entityId: 'rt1',
      clientId: '',
      subject: riskTypesPermission.subject,
      method: 'createRiskType',
      userId: 'u1',
    });
    expect(typeInfo.route).toBe('rt1');
  });
});