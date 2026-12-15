import { HazardExportService } from './hazard-export.service';

describe('HazardExportService', () => {
  const exportService = {
    xlsx: jest.fn(async () => Buffer.from('xlsx')),
    translateExports: jest.fn((key: string) => key),
  };

  const hazardRepo = {
    createQueryBuilder: jest.fn(() => ({
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn(async () => [
        {
          name: 'Slip',
          description: 'Wet floor',
          hazardType: { name: 'Physical' },
          assessmentLinks: [],
          createdBy: { fname: 'Ada', lname: 'Lovelace' },
          createdAt: 1000,
        },
      ]),
    })),
  };

  let service: HazardExportService;

  beforeEach(() => {
    service = new HazardExportService(hazardRepo as any, exportService as any);
  });

  it('exports hazards with expected columns (AC-6)', async () => {
    const rows = await service.loadExportRows({ teamIds: [1] }, {});
    expect(rows[0].name).toBe('Slip');
    expect(rows[0].hazardTypeName).toBe('Physical');
    expect(rows[0].createdByName).toBe('Ada Lovelace');
    const buffer = await service.exportRegisterXlsx({ teamIds: [1] }, {}, 'en');
    expect(buffer.toString()).toBe('xlsx');
  });
});