import { BadRequestException } from '@nestjs/common';
import { JobRolesService } from './job-roles.service';
import { JobRole, JobRoleCategory } from './entities/job-role.entity';
import { shouldTrackEntity } from '../history/track-changes.decorator';

function buildService() {
  const jobRoleRepository = {
    findOne: jest.fn(),
    save: jest.fn(async (row: JobRole) => row),
    create: jest.fn((row: JobRole) => row),
    createQueryBuilder: jest.fn(),
  };
  const userJobRoleRepository = {
    find: jest.fn(async () => []),
    count: jest.fn(async () => 0),
    delete: jest.fn(),
    save: jest.fn(),
    create: jest.fn((row) => row),
  };
  const userRepository = {};
  const service = new JobRolesService(
    jobRoleRepository as any,
    userJobRoleRepository as any,
    userRepository as any,
  );
  return { service, jobRoleRepository, userJobRoleRepository };
}

describe('JobRolesService', () => {
  it('tracks JobRole changes', () => {
    expect(shouldTrackEntity(JobRole)).toBe(true);
  });

  it('refuses deleting a role still assigned to people (AC-5)', async () => {
    const { service, jobRoleRepository, userJobRoleRepository } = buildService();
    jobRoleRepository.findOne.mockResolvedValue({
      id: 'r1',
      deleted: false,
    });
    userJobRoleRepository.count.mockResolvedValue(1);
    await expect(service.remove('r1')).rejects.toMatchObject({
      response: { key: 'JOB_ROLE_003' },
    });
  });

  it('creates job roles with unique names', async () => {
    const { service, jobRoleRepository } = buildService();
    jobRoleRepository.createQueryBuilder.mockReturnValue({
      where: () => ({
        andWhere: () => ({ getOne: async () => null }),
      }),
    });
    jobRoleRepository.create.mockImplementation((row) => row);
    const row = await service.create({
      name: 'Welder',
      category: JobRoleCategory.WORKER,
    } as any);
    expect(row.name).toBe('Welder');
  });

  it('rejects duplicate names', async () => {
    const { service, jobRoleRepository } = buildService();
    jobRoleRepository.createQueryBuilder.mockReturnValue({
      where: () => ({
        andWhere: () => ({ getOne: async () => ({ id: 'x' }) }),
      }),
    });
    await expect(
      service.create({ name: 'Welder' } as any),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});