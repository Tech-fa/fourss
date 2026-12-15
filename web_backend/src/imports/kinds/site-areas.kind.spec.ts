import { DataSource } from 'typeorm';
import { SiteAreasImportKind } from './site-areas.kind';

describe('SiteAreasImportKind', () => {
  it('reports unknown site (AC-5)', async () => {
    const kind = new SiteAreasImportKind({
      manager: {
        getRepository: () => ({
          createQueryBuilder: () => ({
            where: jest.fn().mockReturnThis(),
            andWhere: jest.fn().mockReturnThis(),
            getOne: jest.fn(async () => null),
          }),
        }),
      },
    } as DataSource);
    const result = await kind.validate(
      [
        {
          row: 1,
          data: { site: 'MISSING', name: 'Dock', description: '' },
          errors: [],
        },
      ],
      { actorId: '', teamIds: [] },
    );
    expect(result[0].errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ column: 'site', code: 'IMPORT_019' }),
      ]),
    );
  });
});