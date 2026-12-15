import { MigrationInterface, QueryRunner } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

/** COR 2020 element number → ISO 45001:2018 clause numbers (relation related). */
const SEED_MAPPINGS: { corElement: string; isoNumbers: string[] }[] = [
  { corElement: '1', isoNumbers: ['5.2', '7.5'] },
  { corElement: '2', isoNumbers: ['6.1.2'] },
  { corElement: '3', isoNumbers: ['8.1.2'] },
  { corElement: '4', isoNumbers: ['8.1.4'] },
  { corElement: '5', isoNumbers: ['8.1.1'] },
  { corElement: '6', isoNumbers: ['8.1.2'] },
  { corElement: '7', isoNumbers: ['8.1.1'] },
  { corElement: '8', isoNumbers: ['7.2', '7.3', '7.4'] },
  { corElement: '9', isoNumbers: ['9.1.1'] },
  { corElement: '10', isoNumbers: ['10.2'] },
  { corElement: '11', isoNumbers: ['8.2'] },
  { corElement: '12', isoNumbers: ['9.1.1'] },
  { corElement: '13', isoNumbers: ['6.1.3', '9.1.2'] },
  { corElement: '14', isoNumbers: ['9.3', '8.1.3'] },
];

export class SeedCorIsoCrosswalk1795000000202 implements MigrationInterface {
  name = 'SeedCorIsoCrosswalk1795000000202';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const corVersions = (await queryRunner.query(
      `SELECT id FROM standard_versions WHERE \`key\` = 'cor-2020' AND deleted = 0 LIMIT 1`,
    )) as { id: string }[];
    const isoVersions = (await queryRunner.query(
      `SELECT id FROM standard_versions WHERE \`key\` = 'iso-45001-2018' AND deleted = 0 LIMIT 1`,
    )) as { id: string }[];
    const corVersionId = corVersions[0]?.id;
    const isoVersionId = isoVersions[0]?.id;
    if (!corVersionId || !isoVersionId) {
      console.log(
        'SeedCorIsoCrosswalk1795000000202: skipped — COR 2020 or ISO 45001:2018 tree not loaded',
      );
      return;
    }

    const now = Date.now();
    let inserted = 0;
    for (const row of SEED_MAPPINGS) {
      const corRows = (await queryRunner.query(
        `SELECT id FROM clauses WHERE standard_version_id = ? AND number = ? AND kind = 'element' AND deleted = 0 LIMIT 1`,
        [corVersionId, row.corElement],
      )) as { id: string }[];
      const corClauseId = corRows[0]?.id;
      if (!corClauseId) {
        continue;
      }
      for (const isoNumber of row.isoNumbers) {
        const isoRows = (await queryRunner.query(
          `SELECT id FROM clauses WHERE standard_version_id = ? AND number = ? AND deleted = 0 LIMIT 1`,
          [isoVersionId, isoNumber],
        )) as { id: string }[];
        const isoClauseId = isoRows[0]?.id;
        if (!isoClauseId) {
          continue;
        }
        await queryRunner.query(
          `INSERT INTO clause_crosswalks
            (id, source_clause_id, target_clause_id, relation, note, origin, created_by, created_at, updated_at, deleted)
           VALUES (?, ?, ?, 'related', NULL, 'seed', NULL, ?, ?, 0)`,
          [uuidv4(), corClauseId, isoClauseId, now, now],
        );
        inserted += 1;
      }
    }
    console.log(
      `SeedCorIsoCrosswalk1795000000202: inserted ${inserted} crosswalk row(s)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM clause_crosswalks WHERE origin = 'seed' AND deleted = 0`,
    );
  }
}