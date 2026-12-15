import { parseCsvForKind } from './csv-parse';
import { PEOPLE_IMPORT_COLUMNS } from './kinds/people.kind';

describe('parseCsvForKind', () => {
  it('strips UTF-8 BOM and parses comma-delimited rows', async () => {
    const csv =
      '\uFEFFfirst_name,last_name,email,phone,team,role\n' +
      'A,B,a@example.com,1,Team A,Observer\n';
    const rows = await parseCsvForKind(
      Buffer.from(csv, 'utf8'),
      PEOPLE_IMPORT_COLUMNS.filter((c) =>
        ['first_name', 'last_name', 'email', 'phone', 'team', 'role'].includes(
          c.name,
        ),
      ).map((c) => ({ ...c, required: true })),
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].email).toBe('a@example.com');
  });

  it('detects semicolon delimiter from the header line', async () => {
    const headers = PEOPLE_IMPORT_COLUMNS.map((c) => c.name).join(';');
    const csv = `${headers}\nAlex;Rivera;alex@example.com;416;Ops;Observer;;;;\n`;
    const rows = await parseCsvForKind(Buffer.from(csv, 'utf8'), PEOPLE_IMPORT_COLUMNS);
    expect(rows[0].first_name).toBe('Alex');
    expect(rows[0].manager_email).toBe('');
  });
});