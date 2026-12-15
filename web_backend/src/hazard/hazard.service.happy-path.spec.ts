import { HazardService } from './hazard.service';

const user = { id: 'u1', teamIds: [1] } as any;

function chainQb(rows: unknown[] = [], total?: number) {
  const qb: any = {
    where: jest.fn(() => qb),
    andWhere: jest.fn(() => qb),
    orderBy: jest.fn(() => qb),
    skip: jest.fn(() => qb),
    take: jest.fn(() => qb),
    leftJoinAndSelect: jest.fn(() => qb),
    getOne: jest.fn(async () => null),
    getMany: jest.fn(async () => rows),
    getCount: jest.fn(async () => total ?? rows.length),
  };
  return qb;
}

function build() {
  const hazardTypeRepository: any = {
    findOne: jest.fn(async () => ({ id: 't1', name: 'Chem', deleted: false, isSystem: false })),
    save: jest.fn(async (v) => v),
    create: jest.fn((v) => v),
    createQueryBuilder: jest.fn(() => chainQb()),
    count: jest.fn(async () => 0),
  };
  const hazardRepository: any = {
    findOne: jest.fn(async () => ({
      id: 'h1',
      name: 'Spill',
      teamId: 1,
      deleted: false,
      hazardType: { id: 't1', name: 'Chem' },
      assessmentLinks: [],
    })),
    save: jest.fn(async (v) => v),
    create: jest.fn((v) => v),
    count: jest.fn(async () => 0),
    createQueryBuilder: jest.fn(() =>
      chainQb(
        [
          {
            id: 'h1',
            name: 'Spill',
            teamId: 1,
            hazardType: { id: 't1', name: 'Chem' },
            assessmentLinks: [],
          },
        ],
        1,
      ),
    ),
  };
  const linkService = {
    syncRiskAssessmentLinks: jest.fn(),
  };
  const permissionService = {
    hasPermissions: jest.fn(async () => ({
      hasPermission: true,
      teamIds: [1],
    })),
  };
  const teamService = {
    findById: jest.fn(async () => ({ id: 1, deleted: false })),
  };
  const service = new HazardService(
    hazardTypeRepository,
    hazardRepository,
    linkService as any,
    permissionService as any,
    teamService as any,
    { register: jest.fn() } as any,
  );
  return {
    service,
    hazardTypeRepository,
    hazardRepository,
    linkService,
  };
}

describe('HazardService happy paths', () => {
  it('manages hazard types', async () => {
    const { service, hazardTypeRepository } = build();
    const created = await service.createHazardType({ name: 'Fire' }, user);
    expect(created.id).toBeDefined();
    const page = await service.findAllHazardTypes(user, { page: 1, perPage: 10 });
    expect(page.data).toBeDefined();
    const one = await service.findOneHazardType('t1', user);
    expect(one.name).toBe('Chem');
    await service.updateHazardType('t1', { name: 'Chemical' }, user);
    await service.deleteHazardType('t1', user);
    expect(hazardTypeRepository.save).toHaveBeenCalled();
  });

  it('manages hazards and links', async () => {
    const { service, hazardRepository, linkService } = build();
    const created = await service.createHazard(
      {
        name: 'Slip',
        hazardTypeId: 't1',
        teamId: 1,
        riskAssessmentIds: ['ra-1'],
      } as any,
      user,
    );
    expect(created.id).toBeDefined();
    expect(linkService.syncRiskAssessmentLinks).toHaveBeenCalled();
    const list = await service.findAllHazards(
      user,
      { page: 1, perPage: 10 },
      {},
    );
    expect(list.data.length).toBe(1);
    const detail = await service.findOneHazard('h1', user);
    expect(detail.teamId).toBe(1);
    await service.updateHazard(
      'h1',
      { name: 'Slippery', riskAssessmentIds: [] },
      user,
    );
    await service.deleteHazard('h1', user);
    expect(hazardRepository.save).toHaveBeenCalled();
  });
});