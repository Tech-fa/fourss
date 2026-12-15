import { DataSource } from 'typeorm';
import { JobRoleCategory } from '../../job-roles/entities/job-role.entity';
import { JobRolesImportKind } from './job-roles.kind';

describe('JobRolesImportKind', () => {
  const kind = new JobRolesImportKind({ manager: {} } as DataSource);

  it('reports invalid category (AC-5)', async () => {
    const result = await kind.validate(
      [
        {
          row: 1,
          data: {
            name: 'Role A',
            description: '',
            category: 'invalid',
          },
          errors: [],
        },
      ],
      { actorId: '', teamIds: [] },
    );
    expect(result[0].errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ column: 'category', code: 'IMPORT_033' }),
      ]),
    );
  });

  it('reports duplicate job role names in file', async () => {
    const row = {
      name: 'Welder',
      description: '',
      category: JobRoleCategory.WORKER,
    };
    const result = await kind.validate(
      [
        { row: 1, data: row, errors: [] },
        { row: 2, data: row, errors: [] },
      ],
      { actorId: '', teamIds: [] },
    );
    expect(result[1].errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'IMPORT_032' }),
      ]),
    );
  });
});