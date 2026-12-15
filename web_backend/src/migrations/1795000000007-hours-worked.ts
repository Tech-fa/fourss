import { MigrationInterface, QueryRunner } from 'typeorm';

export class HoursWorked1795000000007 implements MigrationInterface {
  name = 'HoursWorked1795000000007';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`hours_worked\` (
        \`id\` varchar(36) NOT NULL,
        \`site_id\` varchar(36) NOT NULL,
        \`period\` char(7) NOT NULL,
        \`employee_hours\` decimal(12,2) NOT NULL DEFAULT 0,
        \`contractor_hours\` decimal(12,2) NOT NULL DEFAULT 0,
        \`source\` enum ('manual', 'csv') NOT NULL DEFAULT 'manual',
        \`note\` text NULL,
        \`created_by\` varchar(255) NULL,
        \`updated_by\` varchar(255) NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`hours_worked\` ADD CONSTRAINT \`FK_hours_worked_site\` FOREIGN KEY (\`site_id\`) REFERENCES \`sites\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`hours_worked\` ADD CONSTRAINT \`FK_hours_worked_created_by\` FOREIGN KEY (\`created_by\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`hours_worked\` ADD CONSTRAINT \`FK_hours_worked_updated_by\` FOREIGN KEY (\`updated_by\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`hours_worked\` DROP FOREIGN KEY \`FK_hours_worked_updated_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`hours_worked\` DROP FOREIGN KEY \`FK_hours_worked_created_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`hours_worked\` DROP FOREIGN KEY \`FK_hours_worked_site\``,
    );
    await queryRunner.query(`DROP TABLE \`hours_worked\``);
  }
}