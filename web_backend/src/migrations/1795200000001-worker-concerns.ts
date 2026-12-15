import { MigrationInterface, QueryRunner } from 'typeorm';

export class WorkerConcerns1795200000001 implements MigrationInterface {
  name = 'WorkerConcerns1795200000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`worker_concern_settings\` (\`id\` varchar(36) NOT NULL, \`handling_team_id\` int NOT NULL, \`updated_at\` bigint NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`worker_concerns\` (\`id\` varchar(36) NOT NULL, \`reference\` varchar(30) NOT NULL, \`kind\` enum ('suggestion', 'concern') NOT NULL, \`title\` varchar(255) NOT NULL, \`description\` text NOT NULL, \`site_id\` varchar(36) NULL, \`site_area_id\` varchar(36) NULL, \`anonymous\` tinyint NOT NULL, \`submitted_by_id\` varchar(255) NULL, \`tracking_code_hash\` char(64) NULL, \`status\` enum ('submitted', 'under_review', 'responded', 'closed') NOT NULL DEFAULT 'submitted', \`team_id\` int NOT NULL, \`assignee_id\` varchar(255) NULL, \`response\` text NULL, \`responded_at\` bigint NULL, \`responded_by_id\` varchar(255) NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, UNIQUE INDEX \`UQ_worker_concerns_reference\` (\`reference\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`worker_concern_files\` (\`id\` varchar(36) NOT NULL, \`worker_concern_id\` varchar(36) NOT NULL, \`file_id\` varchar(36) NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`worker_concern_settings\` ADD CONSTRAINT \`FK_worker_concern_settings_team\` FOREIGN KEY (\`handling_team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`worker_concerns\` ADD CONSTRAINT \`FK_worker_concerns_site\` FOREIGN KEY (\`site_id\`) REFERENCES \`sites\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`worker_concerns\` ADD CONSTRAINT \`FK_worker_concerns_site_area\` FOREIGN KEY (\`site_area_id\`) REFERENCES \`site_areas\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`worker_concerns\` ADD CONSTRAINT \`FK_worker_concerns_submitted_by\` FOREIGN KEY (\`submitted_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`worker_concerns\` ADD CONSTRAINT \`FK_worker_concerns_team\` FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`worker_concerns\` ADD CONSTRAINT \`FK_worker_concerns_assignee\` FOREIGN KEY (\`assignee_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`worker_concerns\` ADD CONSTRAINT \`FK_worker_concerns_responded_by\` FOREIGN KEY (\`responded_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`worker_concern_files\` ADD CONSTRAINT \`FK_wcf_concern\` FOREIGN KEY (\`worker_concern_id\`) REFERENCES \`worker_concerns\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`worker_concern_files\` ADD CONSTRAINT \`FK_wcf_file\` FOREIGN KEY (\`file_id\`) REFERENCES \`files\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`worker_concern_files\` DROP FOREIGN KEY \`FK_wcf_file\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`worker_concern_files\` DROP FOREIGN KEY \`FK_wcf_concern\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`worker_concerns\` DROP FOREIGN KEY \`FK_worker_concerns_responded_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`worker_concerns\` DROP FOREIGN KEY \`FK_worker_concerns_assignee\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`worker_concerns\` DROP FOREIGN KEY \`FK_worker_concerns_team\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`worker_concerns\` DROP FOREIGN KEY \`FK_worker_concerns_submitted_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`worker_concerns\` DROP FOREIGN KEY \`FK_worker_concerns_site_area\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`worker_concerns\` DROP FOREIGN KEY \`FK_worker_concerns_site\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`worker_concern_settings\` DROP FOREIGN KEY \`FK_worker_concern_settings_team\``,
    );
    await queryRunner.query(`DROP TABLE \`worker_concern_files\``);
    await queryRunner.query(`DROP TABLE \`worker_concerns\``);
    await queryRunner.query(`DROP TABLE \`worker_concern_settings\``);
  }
}