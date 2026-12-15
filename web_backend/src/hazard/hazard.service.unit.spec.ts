import { BadRequestException, NotFoundException } from '@nestjs/common';
import { hazardHttpError } from './hazard.errors';
import { HazardService } from './hazard.service';

describe('HazardService', () => {
  const user = { id: 'u1', teamIds: [1] } as any;

  function build() {
    const hazardTypeRepository = {
      findOne: jest.fn(),
      createQueryBuilder: jest.fn(),
      create: jest.fn(),
      save: jest.fn(async (row) => row),
      count: jest.fn(),
    };
    const hazardRepository = {
      findOne: jest.fn(),
      save: jest.fn(async (row) => row),
      create: jest.fn((row) => row),
      createQueryBuilder: jest.fn(),
      count: jest.fn(async () => 0),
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
    const legalLinkRegistry = { register: jest.fn() };
    const service = new HazardService(
      hazardTypeRepository as any,
      hazardRepository as any,
      linkService as any,
      permissionService as any,
      teamService as any,
      legalLinkRegistry as any,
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

  describe('system hazard types (AC-3)', () => {
    const systemType = {
      id: 'sys-1',
      name: 'Chemical',
      isSystem: true,
      deleted: false,
      parentId: null,
    };

    it('refuses rename, reparent and delete with distinct codes', async () => {
      const { service, hazardTypeRepository } = build();
      hazardTypeRepository.findOne.mockResolvedValue(systemType);
      await expect(
        service.updateHazardType('sys-1', { name: 'New' }, user),
      ).rejects.toMatchObject({
        response: expect.objectContaining({ key: 'HAZARD_018' }),
      });
      await expect(
        service.updateHazardType('sys-1', { parentId: 'other' }, user),
      ).rejects.toMatchObject({
        response: expect.objectContaining({ key: 'HAZARD_019' }),
      });
      await expect(
        service.deleteHazardType('sys-1', user),
      ).rejects.toMatchObject({
        response: expect.objectContaining({ key: 'HAZARD_020' }),
      });
    });

    it('refuses nested parent on create', async () => {
      const { service, hazardTypeRepository } = build();
      const qb = {
        where: () => qb,
        andWhere: () => qb,
        getOne: jest.fn(async () => null),
      };
      hazardTypeRepository.createQueryBuilder.mockReturnValue(qb);
      hazardTypeRepository.findOne.mockResolvedValue({
        id: 'child',
        parentId: 'parent',
        deleted: false,
      });
      await expect(
        service.createHazardType(
          { name: 'Custom', parentId: 'child' },
          user,
        ),
      ).rejects.toMatchObject({
        response: expect.objectContaining({ key: 'HAZARD_022' }),
      });
    });

    it('allows custom type lifecycle under a system parent', async () => {
      const { service, hazardTypeRepository } = build();
      hazardTypeRepository.findOne
        .mockResolvedValueOnce({
          id: 'parent',
          parentId: null,
          deleted: false,
        })
        .mockResolvedValueOnce({
          id: 'custom',
          isSystem: false,
          deleted: false,
          parentId: 'parent',
        })
        .mockResolvedValueOnce({
          id: 'custom',
          isSystem: false,
          deleted: false,
          parentId: 'parent',
        });
      const nameQb = {
        where: () => nameQb,
        andWhere: () => nameQb,
        getOne: jest.fn(async () => null),
      };
      hazardTypeRepository.createQueryBuilder.mockReturnValue(nameQb);
      hazardTypeRepository.create.mockImplementation((row) => row);
      const created = await service.createHazardType(
        { name: 'Site-specific', parentId: 'parent' },
        user,
      );
      expect(created.id).toEqual(expect.any(String));
      await service.updateHazardType('custom', { name: 'Renamed' }, user);
      await service.deleteHazardType('custom', user);
    });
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