import { NotFoundException } from '@nestjs/common';
import { HazardService } from './hazard.service';

describe('HazardService', () => {
  const user = { id: 'u1', teamIds: [1] } as any;

  function build() {
    const hazardTypeRepository = {
      findOne: jest.fn(),
      createQueryBuilder: jest.fn(),
    };
    const hazardRepository = {
      findOne: jest.fn(),
      save: jest.fn(async (row) => row),
      create: jest.fn((row) => row),
      createQueryBuilder: jest.fn(),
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
      hazardTypeRepository as any,
      hazardRepository as any,
      linkService as any,
      permissionService as any,
      teamService as any,
    );
    return {
      service,
      hazardRepository,
      hazardTypeRepository,
      linkService,
    };
  }

  it('creates hazard and syncs assessment links', async () => {
    const { service, hazardTypeRepository, hazardRepository, linkService } =
      build();
    hazardTypeRepository.findOne.mockResolvedValue({ id: 't1' });
    const qb = {
      where: () => qb,
      andWhere: () => qb,
      getOne: jest.fn(async () => null),
    };
    hazardRepository.createQueryBuilder.mockReturnValue(qb);
    const result = await service.createHazard(
      {
        name: 'Slip',
        hazardTypeId: 't1',
        teamId: 1,
        riskAssessmentIds: ['ra-1'],
      } as any,
      user,
    );
    expect(result.id).toEqual(expect.any(String));
    expect(linkService.syncRiskAssessmentLinks).toHaveBeenCalledWith(
      result.id,
      ['ra-1'],
    );
  });

  it('lists hazard types', async () => {
    const { service, hazardTypeRepository } = build();
    const qb = {
      where: () => qb,
      andWhere: () => qb,
      orderBy: () => qb,
      skip: () => qb,
      take: () => qb,
      getCount: jest.fn(async () => 1),
      getMany: jest.fn(async () => [{ id: 't1', name: 'Chem' }]),
    };
    hazardTypeRepository.createQueryBuilder.mockReturnValue(qb);
    const page = await service.findAllHazardTypes(user, {});
    expect(page.data).toHaveLength(1);
  });

  it('soft-deletes hazard', async () => {
    const { service, hazardRepository } = build();
    hazardRepository.findOne.mockResolvedValue({
      id: 'h1',
      teamId: 1,
      deleted: false,
    });
    const result = await service.deleteHazard('h1', user);
    expect(result.id).toBe('h1');
    expect(hazardRepository.save).toHaveBeenCalled();
  });

  it('hides hazards outside accessible teams', async () => {
    const { service, hazardRepository } = build();
    hazardRepository.findOne.mockResolvedValue({
      id: 'h1',
      teamId: 2,
      deleted: false,
      hazardType: { id: 't1', name: 'Type' },
      assessmentLinks: [],
    });
    await expect(service.findOneHazard('h1', user)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});