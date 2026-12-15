import { BadRequestException } from '@nestjs/common';
import { UsersService } from './user.service';

function buildService() {
  const userRepository = {
    findOne: jest.fn(),
    save: jest.fn(async (u) => u),
    update: jest.fn(),
  };
  const sitesService = {
    assertSiteLink: jest.fn(),
  };
  const jobRolesService = {
    syncUserJobRoles: jest.fn(),
  };
  const cacheService = { evictData: jest.fn() };
  const service = new UsersService(
    userRepository as any,
    {} as any,
    {} as any,
    {} as any,
    {} as any,
    {} as any,
    {} as any,
    cacheService as any,
    {} as any,
    { get: jest.fn(), listTypes: jest.fn(() => []) } as any,
    sitesService as any,
    jobRolesService as any,
  );
  return { service, userRepository, sitesService, jobRolesService };
}

describe('UsersService organization', () => {
  it('refuses self as manager (AC-5)', async () => {
    const { service, userRepository } = buildService();
    userRepository.findOne.mockResolvedValue({
      id: 'p1',
      deleted: false,
    });
    await expect(
      service.updateOrganization('p1', { managerId: 'p1' }),
    ).rejects.toMatchObject({ response: { key: 'USER_030' } });
  });

  it('refuses a manager loop (AC-5)', async () => {
    const { service, userRepository } = buildService();
    userRepository.findOne
      .mockResolvedValueOnce({ id: 'p1', deleted: false })
      .mockResolvedValueOnce({ id: 'm1', managerId: 'p1', deleted: false });
    await expect(
      service.updateOrganization('p1', { managerId: 'm1' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('syncs job roles on organization update (AC-5)', async () => {
    const { service, userRepository, jobRolesService } = buildService();
    const user = { id: 'p1', deleted: false, primarySiteId: null };
    userRepository.findOne
      .mockResolvedValueOnce(user)
      .mockResolvedValueOnce({
        ...user,
        userJobRoles: [],
      });
    await service.updateOrganization('p1', {
      jobRoleIds: ['r1', 'r2'],
    });
    expect(jobRolesService.syncUserJobRoles).toHaveBeenCalledWith('p1', [
      'r1',
      'r2',
    ]);
  });
});