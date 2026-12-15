import { DataSource, EntityManager } from 'typeorm';
import { SiteType } from '../../sites/entities/site.entity';
import { SitesImportKind } from './sites.kind';

function managerStub(overrides: {
  sites?: unknown[];
  users?: unknown[];
}): EntityManager {
  const siteRepo = {
    findOne: jest.fn(async (opts: { where?: { isMainOffice?: boolean } }) => {
      if (opts?.where?.isMainOffice) {
        return overrides.sites?.find((s: any) => s.isMainOffice) ?? null;
      }
      return null;
    }),
    createQueryBuilder: jest.fn(() => {
      const api = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn(async () => null),
      };
      return api;
    }),
  };
  const userRepo = {
    createQueryBuilder: jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getOne: jest.fn(async () => null),
    })),
  };
  return {
    getRepository: jest.fn((entity: { name?: string }) => {
      if (entity.name === 'Site') return siteRepo;
      return userRepo;
    }),
  } as unknown as EntityManager;
}

describe('SitesImportKind', () => {
  const kind = new SitesImportKind({
    manager: managerStub({}),
  } as DataSource);

  it('reports invalid time zone per row (AC-5)', async () => {
    const rows = [
      {
        row: 1,
        data: {
          name: 'Site A',
          code: '',
          type: SiteType.OFFICE,
          time_zone: 'Not/AZone',
          is_main_office: '',
        },
        errors: [],
      },
    ];
    const result = await kind.validate(rows, { actorId: '', teamIds: [] });
    expect(result[0].errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ column: 'time_zone', code: 'IMPORT_025' }),
      ]),
    );
  });

  it('reports duplicate site code in file', async () => {
    const base = {
      name: 'A',
      code: 'X1',
      type: SiteType.OFFICE,
      is_main_office: '',
    };
    const result = await kind.validate(
      [
        { row: 1, data: { ...base, name: 'One' }, errors: [] },
        { row: 2, data: { ...base, name: 'Two' }, errors: [] },
      ],
      { actorId: '', teamIds: [] },
    );
    expect(result[1].errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'IMPORT_030' }),
      ]),
    );
  });
});