import { NonConformityExportService } from './non-conformity-export.service';

describe('NonConformityExportService', () => {
  const exportService = {
    xlsx: jest.fn(async () => Buffer.from('xlsx')),
    pdf: jest.fn(async () => Buffer.from('%PDF')),
    translateExports: jest.fn((key: string) => key),
    buildPdfContext: jest.fn(() => ({
      t: (k: string) => k,
      locale: 'en',
      dir: 'ltr' as const,
      formatDate: () => '',
      formatDateTime: () => '',
    })),
  };

  const ncService = {
    findAllNonConformities: jest.fn(async () => [{ id: 'nc-1' }]),
    findOneNonConformity: jest.fn(async () => ({
      id: 'nc-1',
      problemStatement: 'Problem',
      correctiveActions: [],
    })),
  };

  const ncRepo = {
    createQueryBuilder: jest.fn(() => ({
      leftJoin: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getMany: jest.fn(async () => [
        {
          id: 'nc-1',
          name: 'NC-1',
          problemStatement: 'P',
          status: 'OPEN',
          dateReported: 1,
          dueDate: 2,
          needsInvestigation: false,
          createdAt: 3,
          team: { name: 'T1' },
          nonConformityType: { name: 'Type' },
          category: { name: 'Cat' },
          nonConformityRiskLevel: { name: 'Major' },
          responsibleUser: { fname: 'A', lname: 'B' },
          representativeType: 'EXTERNAL',
          representative: null,
        },
      ]),
    })),
  };

  const iaRepo = {
    createQueryBuilder: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn(async () => []),
    })),
    find: jest.fn(async () => []),
  };

  const caRepo = {
    createQueryBuilder: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn(async () => []),
    })),
  };

  const rcaRepo = { find: jest.fn(async () => []) };

  let service: NonConformityExportService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new NonConformityExportService(
      ncRepo as any,
      iaRepo as any,
      caRepo as any,
      rcaRepo as any,
      ncService as any,
      exportService as any,
    );
  });

  it('scopes export rows to the same list query result (AC-5)', async () => {
    const user = { teamIds: [1] };
    const rows = await service.loadExportRows(user, { teamId: '1' });
    expect(ncService.findAllNonConformities).toHaveBeenCalledWith(user, {
      teamId: '1',
    });
    expect(rows).toHaveLength(1);
    expect(rows[0].teamName).toBe('T1');
  });

  it('returns xlsx buffer for register export (AC-5)', async () => {
    const buffer = await service.exportRegisterXlsx({ teamIds: [1] }, {}, 'en');
    expect(exportService.xlsx).toHaveBeenCalled();
    expect(buffer.toString()).toBe('xlsx');
  });
});