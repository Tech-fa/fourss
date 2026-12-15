import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { JobRole, JobRoleCategory } from './entities/job-role.entity';
import { UserJobRole } from './entities/user-job-role.entity';
import { jobRoleHttpError } from './job-roles.errors';
import {
  CreateJobRoleDto,
  JobRoleListQueryDto,
  JobRolePersonDto,
  JobRoleResponseDto,
  UpdateJobRoleDto,
} from './dtos';
import { PaginatedResponse } from '../common/pagination';
import { User } from '../user/user.entity';

@Injectable()
export class JobRolesService {
  private readonly logger = new Logger(JobRolesService.name);

  constructor(
    @InjectRepository(JobRole)
    private readonly jobRoleRepository: Repository<JobRole>,
    @InjectRepository(UserJobRole)
    private readonly userJobRoleRepository: Repository<UserJobRole>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  private mapRole(row: JobRole): JobRoleResponseDto {
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      category: row.category,
      active: row.active,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  private async assertUniqueName(name: string, excludeId?: string) {
    const qb = this.jobRoleRepository
      .createQueryBuilder('role')
      .where('LOWER(role.name) = LOWER(:name)', { name: name.trim() })
      .andWhere('role.deleted = :deleted', { deleted: false });
    if (excludeId) {
      qb.andWhere('role.id != :id', { id: excludeId });
    }
    if (await qb.getOne()) {
      throw new BadRequestException(jobRoleHttpError('JOB_ROLE_002'));
    }
  }

  async create(dto: CreateJobRoleDto): Promise<JobRoleResponseDto> {
    await this.assertUniqueName(dto.name);
    const now = Date.now();
    const row = this.jobRoleRepository.create({
      id: uuidv4(),
      name: dto.name.trim(),
      description: dto.description ?? null,
      category: dto.category ?? JobRoleCategory.WORKER,
      active: dto.active ?? true,
      createdAt: now,
      updatedAt: now,
      deleted: false,
    });
    const saved = await this.jobRoleRepository.save(row);
    return this.mapRole(saved);
  }

  async findAll(
    query: JobRoleListQueryDto,
  ): Promise<PaginatedResponse<JobRoleResponseDto>> {
    const page = Number(query.page) || 1;
    const perPage = Number(query.perPage) || 10;
    const qb = this.jobRoleRepository
      .createQueryBuilder('role')
      .where('role.deleted = :deleted', { deleted: false })
      .orderBy('role.name', 'ASC');
    if (query.search) {
      qb.andWhere('LOWER(role.name) LIKE LOWER(:search)', {
        search: `%${query.search}%`,
      });
    }
    const total = await qb.getCount();
    const rows = await qb
      .skip((page - 1) * perPage)
      .take(perPage)
      .getMany();
    return {
      data: rows.map((r) => this.mapRole(r)),
      currentPage: page,
      perPage,
      totalCount: total,
    };
  }

  async findOne(id: string): Promise<JobRoleResponseDto> {
    const row = await this.jobRoleRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(jobRoleHttpError('JOB_ROLE_001'));
    }
    return this.mapRole(row);
  }

  async update(id: string, dto: UpdateJobRoleDto): Promise<JobRoleResponseDto> {
    const row = await this.jobRoleRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(jobRoleHttpError('JOB_ROLE_001'));
    }
    if (dto.name) {
      await this.assertUniqueName(dto.name, id);
      row.name = dto.name.trim();
    }
    if (dto.description !== undefined) row.description = dto.description;
    if (dto.category !== undefined) row.category = dto.category;
    if (dto.active !== undefined) row.active = dto.active;
    row.updatedAt = Date.now();
    await this.jobRoleRepository.save(row);
    return this.mapRole(row);
  }

  async remove(id: string): Promise<{ id: string }> {
    const row = await this.jobRoleRepository.findOne({
      where: { id, deleted: false },
    });
    if (!row) {
      throw new NotFoundException(jobRoleHttpError('JOB_ROLE_001'));
    }
    const assigned = await this.userJobRoleRepository.count({
      where: { jobRoleId: id },
    });
    if (assigned > 0) {
      throw new BadRequestException(jobRoleHttpError('JOB_ROLE_003'));
    }
    row.deleted = true;
    row.updatedAt = Date.now();
    await this.jobRoleRepository.save(row);
    return { id };
  }

  async findPeople(id: string): Promise<JobRolePersonDto[]> {
    await this.findOne(id);
    const links = await this.userJobRoleRepository.find({
      where: { jobRoleId: id },
      relations: ['user'],
    });
    return links
      .filter((link) => link.user && !link.user.deleted)
      .map((link) => ({
        id: link.user.id,
        fname: link.user.fname,
        lname: link.user.lname,
        email: link.user.email,
      }));
  }

  async syncUserJobRoles(userId: string, jobRoleIds: string[] | undefined) {
    if (jobRoleIds === undefined) {
      return;
    }
    const unique = [...new Set(jobRoleIds)];
    for (const roleId of unique) {
      const role = await this.jobRoleRepository.findOne({
        where: { id: roleId, deleted: false, active: true },
      });
      if (!role) {
        throw new NotFoundException(jobRoleHttpError('JOB_ROLE_001'));
      }
    }
    await this.userJobRoleRepository.delete({ userId });
    const now = Date.now();
    if (unique.length) {
      const rows = unique.map((jobRoleId) =>
        this.userJobRoleRepository.create({
          id: uuidv4(),
          userId,
          jobRoleId,
          createdAt: now,
        }),
      );
      await this.userJobRoleRepository.save(rows);
    }
  }
}