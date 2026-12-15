import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AuditFindingGradeService } from './audit-finding-grade.service';
import {
  AuditFindingGrade,
  AuditFindingGradeCategory,
} from './entities/audit-finding-grade.entity';

function buildGradeRepo() {
  const grades: AuditFindingGrade[] = [
    {
      id: 'major',
      code: 'major_nc',
      name: 'Major nonconformity',
      category: AuditFindingGradeCategory.NON_CONFORMITY,
      colour: '#dc2626',
      sortOrder: 1,
      isDefault: true,
      createdAt: 1,
      updatedAt: 1,
      deleted: false,
    } as AuditFindingGrade,
    {
      id: 'minor',
      code: 'minor_nc',
      name: 'Minor nonconformity',
      category: AuditFindingGradeCategory.NON_CONFORMITY,
      colour: '#f97316',
      sortOrder: 2,
      isDefault: true,
      createdAt: 2,
      updatedAt: 2,
      deleted: false,
    } as AuditFindingGrade,
  ];

  return {
    find: jest.fn(async () => grades.filter((g) => !g.deleted)),
    findOne: jest.fn(async (opts: { where: object | object[] }) => {
      const whereList = Array.isArray(opts.where) ? opts.where : [opts.where];
      for (const where of whereList) {
        const w = where as Partial<AuditFindingGrade>;
        const match = grades.find(
          (g) =>
            !g.deleted &&
            (w.id === undefined || g.id === w.id) &&
            (w.code === undefined || g.code === w.code),
        );
        if (match) return match;
      }
      return null;
    }),
    save: jest.fn(async (g: AuditFindingGrade) => {
      if (!g.id) {
        g.id = `grade-${grades.length + 1}`;
      }
      const idx = grades.findIndex((row) => row.id === g.id);
      if (idx >= 0) grades[idx] = g;
      else grades.push(g);
      return g;
    }),
    create: jest.fn((g: AuditFindingGrade) => g),
    count: jest.fn(async (opts?: { where?: Partial<AuditFindingGrade> }) => {
      if (!opts?.where) return grades.filter((g) => !g.deleted).length;
      return grades.filter(
        (g) =>
          !g.deleted &&
          (opts.where!.category === undefined ||
            g.category === opts.where!.category),
      ).length;
    }),
    createQueryBuilder: jest.fn().mockReturnValue({
      select: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getRawOne: jest.fn().mockResolvedValue({ max: 5 }),
    }),
  };
}

describe('AuditFindingGradeService', () => {
  it('lists active grades and loads by id or code', async () => {
    const gradeRepository = buildGradeRepo();
    const service = new AuditFindingGradeService(
      gradeRepository as any,
      {} as any,
    );
    const list = await service.list();
    expect(list).toHaveLength(2);
    const byId = await service.getById('major');
    expect(byId.code).toBe('major_nc');
    const byCode = await service.getByIdOrCode('minor_nc');
    expect(byCode.id).toBe('minor');
    await expect(service.getById('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('refuses deleting seeded grades or the last grade in a category', async () => {
    const gradeRepository = buildGradeRepo();
    const service = new AuditFindingGradeService(
      gradeRepository as any,
      {} as any,
    );
    await expect(service.remove('major')).rejects.toMatchObject({
      response: { key: 'AUDIT_089' },
    });
    jest.spyOn(service, 'getById').mockResolvedValueOnce({
      id: 'custom-only',
      code: 'custom_x',
      isDefault: false,
      category: AuditFindingGradeCategory.OBSERVATION,
      deleted: false,
    } as AuditFindingGrade);
    gradeRepository.count.mockResolvedValueOnce(1);
    await expect(service.remove('custom-only')).rejects.toMatchObject({
      response: { key: 'AUDIT_090' },
    });
    jest.restoreAllMocks();

    const custom = await service.create({
      name: 'Extra NC',
      category: AuditFindingGradeCategory.NON_CONFORMITY,
      colour: '#000000',
    });
    gradeRepository.count.mockResolvedValueOnce(3);
    await service.remove(custom.id);
    expect(gradeRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ id: custom.id, deleted: true }),
    );
  });

  it('creates, updates and ensures seed rows', async () => {
    const gradeRepository = buildGradeRepo();
    const service = new AuditFindingGradeService(
      gradeRepository as any,
      {} as any,
    );
    const created = await service.create({
      name: 'Critical nonconformity',
      category: AuditFindingGradeCategory.NON_CONFORMITY,
      colour: '#991b1b',
    });
    expect(created.name).toBe('Critical nonconformity');
    expect(created.isDefault).toBe(false);
    const updated = await service.update(created.id, { name: 'Critical NC' });
    expect(updated.name).toBe('Critical NC');
    await service.ensureSeeded();
    expect(gradeRepository.save).toHaveBeenCalled();
  });
});