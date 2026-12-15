import { MigrationInterface, QueryRunner } from 'typeorm';
import {
  applyHazardCategorySeed,
  revertHazardCategorySeed,
} from '../hazard/hazard-categories.seed';

export class HazardCategories1795200000000 implements MigrationInterface {
  name = 'HazardCategories1795200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`hazard_types\` ADD \`code\` varchar(64) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`hazard_types\` ADD \`parent_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`hazard_types\` ADD \`is_system\` tinyint NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`UQ_hazard_types_code\` ON \`hazard_types\` (\`code\`)`,
    );
    await queryRunner.query(
      `ALTER TABLE \`hazard_types\` ADD CONSTRAINT \`FK_hazard_types_parent\` FOREIGN KEY (\`parent_id\`) REFERENCES \`hazard_types\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await applyHazardCategorySeed(queryRunner);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await revertHazardCategorySeed(queryRunner);
    await queryRunner.query(
      `ALTER TABLE \`hazard_types\` DROP FOREIGN KEY \`FK_hazard_types_parent\``,
    );
    await queryRunner.query(
      `DROP INDEX \`UQ_hazard_types_code\` ON \`hazard_types\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`hazard_types\` DROP COLUMN \`is_system\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`hazard_types\` DROP COLUMN \`parent_id\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`hazard_types\` DROP COLUMN \`code\``,
    );
  }
}