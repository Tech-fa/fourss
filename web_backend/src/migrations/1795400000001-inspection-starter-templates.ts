import { MigrationInterface, QueryRunner } from 'typeorm';
import {
  resolveClauseIdFromDb,
  runInspectionStarterSeed,
} from '../inspection/starter-seed.runner';

export class InspectionStarterTemplates1795400000001
  implements MigrationInterface
{
  name = 'InspectionStarterTemplates1795400000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const users = (await queryRunner.query(
      `SELECT id FROM users ORDER BY created_at ASC LIMIT 1`,
    )) as { id: string }[];
    const seedUser = users[0]?.id ?? 'seed';

    await runInspectionStarterSeed(
      queryRunner,
      (ref) => resolveClauseIdFromDb(queryRunner, ref),
      seedUser,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE ic FROM inspection_template_clauses ic
       INNER JOIN inspection_templates t ON t.id = ic.template_id
       WHERE t.is_starter = 1`,
    );
    await queryRunner.query(
      `DELETE iet FROM inspection_template_equipment_types iet
       INNER JOIN inspection_templates t ON t.id = iet.template_id
       WHERE t.is_starter = 1`,
    );
    await queryRunner.query(
      `DELETE v FROM inspection_template_versions v
       INNER JOIN inspection_templates t ON t.id = v.template_id
       WHERE t.is_starter = 1`,
    );
    await queryRunner.query(
      `DELETE FROM inspection_templates WHERE is_starter = 1`,
    );
    await queryRunner.query(
      `DELETE FROM equipment_types WHERE seed_key IS NOT NULL`,
    );
  }
}