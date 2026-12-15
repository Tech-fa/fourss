import { MigrationInterface, QueryRunner } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

const SEED = [
  { key: 'people', name: 'People', sortOrder: 1 },
  { key: 'method', name: 'Method', sortOrder: 2 },
  { key: 'equipment', name: 'Equipment', sortOrder: 3 },
  { key: 'materials', name: 'Materials', sortOrder: 4 },
  { key: 'environment', name: 'Environment', sortOrder: 5 },
  { key: 'management', name: 'Management', sortOrder: 6 },
];

export class NcCauseCategories1795000000302 implements MigrationInterface {
  name = 'NcCauseCategories1795000000302';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`non_conformity_risk_levels\` ADD \`is_major\` tinyint NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `UPDATE \`non_conformity_risk_levels\` SET \`is_major\` = 1 WHERE LOWER(\`name\`) = 'major'`,
    );

    await queryRunner.query(
      `ALTER TABLE \`rca_ce_causes\` ADD \`cause_category_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`rca_fivewhy_steps\` ADD \`cause_category_id\` varchar(36) NULL`,
    );

    await queryRunner.query(
      `CREATE TABLE \`nc_cause_categories\` (
        \`id\` varchar(36) NOT NULL,
        \`key\` varchar(64) NULL,
        \`name\` varchar(255) NOT NULL,
        \`description\` text NULL,
        \`sort_order\` int NOT NULL DEFAULT 0,
        \`active\` tinyint NOT NULL DEFAULT 1,
        \`created_by_id\` varchar(255) NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`UQ_nc_cause_categories_key\` (\`key\`)
      ) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_cause_categories\` ADD CONSTRAINT \`FK_nc_cause_categories_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`rca_ce_causes\` ADD CONSTRAINT \`FK_rca_ce_causes_cause_category\` FOREIGN KEY (\`cause_category_id\`) REFERENCES \`nc_cause_categories\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`rca_fivewhy_steps\` ADD CONSTRAINT \`FK_rca_fivewhy_cause_category\` FOREIGN KEY (\`cause_category_id\`) REFERENCES \`nc_cause_categories\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    const now = Date.now();
    for (const row of SEED) {
      const id = uuidv4();
      await queryRunner.query(
        `INSERT INTO \`nc_cause_categories\` (\`id\`, \`key\`, \`name\`, \`sort_order\`, \`active\`, \`created_at\`, \`updated_at\`, \`deleted\`) VALUES (?, ?, ?, ?, 1, ?, ?, 0)`,
        [id, row.key, row.name, row.sortOrder, now, now],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`rca_fivewhy_steps\` DROP FOREIGN KEY \`FK_rca_fivewhy_cause_category\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`rca_ce_causes\` DROP FOREIGN KEY \`FK_rca_ce_causes_cause_category\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_cause_categories\` DROP FOREIGN KEY \`FK_nc_cause_categories_created_by\``,
    );
    await queryRunner.query(`DROP TABLE \`nc_cause_categories\``);
    await queryRunner.query(
      `ALTER TABLE \`rca_fivewhy_steps\` DROP COLUMN \`cause_category_id\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`rca_ce_causes\` DROP COLUMN \`cause_category_id\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformity_risk_levels\` DROP COLUMN \`is_major\``,
    );
  }
}