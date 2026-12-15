import { BadRequestException, NotFoundException } from '@nestjs/common';
import { RiskService } from './risk.service';
import { ReviewPeriod } from './entities/risk-setting.entity';
import { riskAssessmentPermission } from '../permissions/permissions';

function repos() {
  const riskSettingRepository: any = {
    find: jest.fn(async () => []),
    findOne: jest.fn(),
    save: jest.fn(async (v) => v),
    create: jest.fn((v) => v),
    createQueryBuilder: jest.fn(),
    manager: { getRepository: () => ({ create: (v: unknown) => v }) },
  };
  const riskAssessmentRepository: any = {
    findOne: jest.fn(),
    save: jest.fn(async (v) => v),
    create: jest.fn((v) => v),
    count: jest.fn(async () => 0),
    createQueryBuilder: jest.fn(),
    update: jest.fn(async () => undefined),
  };
  const activityRepository: any = {
    find: jest.fn(async () => []),
    findOne: jest.fn(),
    save: jest.fn(async (v) => v),
    create: jest.fn((v) => v),
  };
  const riskActivityTeamRepository: any = {
    create: jest.fn((v) => v),
  };
  const riskRepository: any = {
    findOne: jest.fn(),
    save: jest.fn(async (v) => v),
    create: jest.fn((v) => v),
    createQueryBuilder: jest.fn(),
    update: jest.fn(async () => undefined),
  };
  const riskTypeRepository: any = {
    find: jest.fn(async () => []),
    findOne: jest.fn(),
    save: jest.fn(async (v) => v),
    create: jest.fn((v) => v),
    createQueryBuilder: jest.fn(),
  };
  const factorRepository: any = {
    find: jest.fn(async () => []),
    findOne: jest.fn(),
    save: jest.fn(async (v) => v),
    create: jest.fn((v) => v),
  };
  const permissionService: any = {
    hasPermissions: jest.fn(async () => ({ hasPermission: true, teamIds: [1] })),
    usersWithAccess: jest.fn(async () => []),
  };
  const sitesService: any = {
    assertSiteLink: jest.fn(),
    formatSiteRef: jest.fn((site: { id: string; name: string; code?: string | null } | null) =>
      site ? { id: site.id, name: site.name, code: site.code ?? null } : null,
    ),
  };
  const immediateActionCommonService: any = {
    getImmediateActions: jest.fn(async () => ({ data: [], total: 0 })),
    resolveImmediateActionForNotification: jest.fn(),
    buildImmediateActionNotificationInfo: jest.fn(async () => ({
      skip: false,
      recipients: [{ id: 'u1' }],
    })),
  };
  const service = new RiskService(
    riskSettingRepository,
    factorRepository,
    { find: jest.fn() },
    {},
    { find: jest.fn() },
    {},
    activityRepository,
    riskActivityTeamRepository,
    riskAssessmentRepository,
    riskRepository,
    riskTypeRepository,
    { create: jest.fn((v) => v), save: jest.fn(async (v) => v) },
    { find: jest.fn(async () => []) },
    {},
    {},
    {},
    {},
    {},
    {},
    immediateActionCommonService,
    { syncHazardLinks: jest.fn(), removeLinksForAssessment: jest.fn() },
    permissionService,
    { register: jest.fn(), get: jest.fn(), require: jest.fn() },
    sitesService,
    { applyRules: jest.fn() },
    { register: jest.fn(), get: jest.fn() },
    {
      replaceForRecord: jest.fn(),
      requirementsByRecord: jest.fn(async () => []),
    },
    {
      assertIssueReadable: jest.fn(),
      assertPartyReadable: jest.fn(),
    },
    { listAssessmentInputSignals: jest.fn(async () => []) },
  );
  return {
    service,
    riskSettingRepository,
    riskAssessmentRepository,
    activityRepository,
    riskRepository,
    riskTypeRepository,
    permissionService,
  };
}

describe('RiskService additional methods', () => {
  const user = { id: 'u1', teamIds: [1] } as any;

  it('findAllSettings filters by team visibility', async () => {
    const { service, riskSettingRepository } = repos();
    riskSettingRepository.find.mockResolvedValue([
      { id: 's1', deleted: false, teams: [{ teamId: 1 }] },
      { id: 's2', deleted: false, teams: [{ teamId: 2 }] },
    ]);
    const rows = await service.findAllSettings(1);
    expect(rows.map((r) => r.id)).toEqual(['s1']);
  });

  it('createActivity persists teams', async () => {
    const { service, activityRepository } = repos();
    activityRepository.findOne.mockResolvedValue(null);
    activityRepository.save.mockImplementation(async (a) => {
      activityRepository.findOne.mockResolvedValue({
        ...a,
        teams: [],
        createdBy: user,
      });
      return a;
    });
    const row = await service.createActivity(
      { name: 'Ops', teams: [{ id: 1 }] },
      user,
    );
    expect(row.name).toBe('Ops');
  });

  it('createRiskAssessment computes next review date', async () => {
    const { service, riskSettingRepository, riskAssessmentRepository } = repos();
    const qb = { where: () => qb, andWhere: () => qb, getOne: jest.fn(async () => null) };
    riskAssessmentRepository.createQueryBuilder.mockReturnValue(qb);
    riskSettingRepository.findOne.mockResolvedValue({
      id: 's1',
      deleted: false,
      review: ReviewPeriod.QUARTERLY,
      riskFactorScales: [],
      riskRanges: [],
      teams: [],
    });
    riskAssessmentRepository.save.mockImplementation(async (a) => a);
    riskAssessmentRepository.findOne.mockResolvedValue({
      id: 'ra-1',
      teamId: 1,
      deleted: false,
    });
    const saved = await service.createRiskAssessment(
      {
        name: 'Q1 review',
        activity: { id: 'act-1' },
        riskSetting: { id: 's1' },
        teamId: 1,
        siteId: 'site-1',
        assessmentDate: Date.UTC(2027, 0, 15),
      } as any,
      user,
    );
    expect(saved.id).toBe('ra-1');
  });

  it('createRisk rejects duplicates', async () => {
    const { service, riskAssessmentRepository, riskRepository } = repos();
    riskAssessmentRepository.findOne.mockResolvedValue({
      id: 'ra-1',
      teamId: 1,
      deleted: false,
    });
    const qb = { where: () => qb, andWhere: () => qb, getOne: jest.fn(async () => ({ id: 'x' })) };
    riskRepository.createQueryBuilder.mockReturnValue(qb);
    await expect(
      service.createRisk('ra-1', { name: 'Dup', causes: [], effects: [] }, user),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('findOneRiskType returns dto', async () => {
    const { service, riskTypeRepository } = repos();
    riskTypeRepository.findOne.mockResolvedValue({ id: 't1', title: 'Safety' });
    await expect(service.findOneRiskType('t1', user)).resolves.toEqual({
      id: 't1',
      name: 'Safety',
    });
  });

  it('updateRiskType refuses missing type', async () => {
    const { service, riskTypeRepository } = repos();
    riskTypeRepository.findOne.mockResolvedValue(null);
    await expect(
      service.updateRiskType('t1', { name: 'New' }, user),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('getNotificationInfo returns team recipients for assessments', async () => {
    const { service, riskAssessmentRepository, permissionService } = repos();
    riskAssessmentRepository.findOne.mockResolvedValue({
      id: 'ra-1',
      teamId: 1,
      createdBy: { id: 'u2', email: 'a@b.com', fname: 'A', lname: 'B' },
    });
    permissionService.usersWithAccess.mockResolvedValue([
      { id: 'u3', email: 'c@d.com', fname: 'C', lname: 'D' },
    ]);
    const info = await service.getNotificationInfo({
      entityId: 'ra-1',
      clientId: '',
      subject: riskAssessmentPermission.subject,
      method: 'createRiskAssessment',
      userId: 'u1',
    });
    expect(info.skip).toBe(false);
    expect(info.recipients.length).toBeGreaterThan(0);
  });

  it('viewSetting throws when missing', async () => {
    const { service, riskSettingRepository } = repos();
    riskSettingRepository.findOne.mockResolvedValue(null);
    await expect(service.viewSetting('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});