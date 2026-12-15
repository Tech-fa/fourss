import { MigrationInterface, QueryRunner } from 'typeorm';

export class LegalRegister1795000000010 implements MigrationInterface {
  name = 'LegalRegister1795000000010';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`legal_topics\` (
        \`id\` varchar(36) NOT NULL,
        \`name\` varchar(100) NOT NULL,
        \`sort_order\` int NOT NULL DEFAULT 0,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      CREATE TABLE \`legal_instruments\` (
        \`id\` varchar(36) NOT NULL,
        \`jurisdiction\` enum('federal','ontario','municipal') NOT NULL,
        \`instrument_type\` enum('act','regulation','code','standard','permit','order','contract','collective_agreement','corporate_standard') NOT NULL,
        \`title\` varchar(255) NOT NULL,
        \`citation\` varchar(255) NOT NULL,
        \`issuer\` varchar(255) NULL,
        \`source_url\` varchar(1000) NULL,
        \`version_label\` varchar(100) NULL,
        \`effective_date\` bigint NULL,
        \`notes\` text NULL,
        \`created_by_id\` varchar(255) NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      CREATE TABLE \`legal_requirements\` (
        \`id\` varchar(36) NOT NULL,
        \`instrument_id\` varchar(36) NOT NULL,
        \`section\` varchar(100) NOT NULL,
        \`summary\` text NOT NULL,
        \`topic_id\` varchar(36) NOT NULL,
        \`applicability\` enum('applicable','partly','not_applicable') NOT NULL,
        \`applicability_rationale\` text NULL,
        \`all_sites\` tinyint NOT NULL DEFAULT 1,
        \`owner_id\` varchar(255) NOT NULL,
        \`team_id\` int NOT NULL,
        \`compliance_method\` text NULL,
        \`evidence_expected\` text NULL,
        \`created_by_id\` varchar(255) NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      CREATE TABLE \`legal_requirement_sites\` (
        \`id\` varchar(36) NOT NULL,
        \`legal_requirement_id\` varchar(36) NOT NULL,
        \`site_id\` varchar(36) NOT NULL,
        \`site_area_id\` varchar(36) NULL,
        UNIQUE INDEX \`UQ_legal_req_site_area\` (\`legal_requirement_id\`, \`site_id\`, \`site_area_id\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      CREATE TABLE \`legal_requirement_job_roles\` (
        \`id\` varchar(36) NOT NULL,
        \`legal_requirement_id\` varchar(36) NOT NULL,
        \`job_role_id\` varchar(36) NOT NULL,
        UNIQUE INDEX \`UQ_legal_req_job_role\` (\`legal_requirement_id\`, \`job_role_id\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(`
      CREATE TABLE \`legal_requirement_links\` (
        \`id\` varchar(36) NOT NULL,
        \`legal_requirement_id\` varchar(36) NOT NULL,
        \`record_type\` varchar(50) NOT NULL,
        \`record_id\` varchar(36) NOT NULL,
        \`created_by_id\` varchar(255) NULL,
        \`created_at\` bigint NOT NULL,
        UNIQUE INDEX \`UQ_legal_req_link\` (\`legal_requirement_id\`, \`record_type\`, \`record_id\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);
    await queryRunner.query(
      `ALTER TABLE \`legal_instruments\` ADD CONSTRAINT \`FK_legal_instruments_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirements\` ADD CONSTRAINT \`FK_legal_req_instrument\` FOREIGN KEY (\`instrument_id\`) REFERENCES \`legal_instruments\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirements\` ADD CONSTRAINT \`FK_legal_req_topic\` FOREIGN KEY (\`topic_id\`) REFERENCES \`legal_topics\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirements\` ADD CONSTRAINT \`FK_legal_req_owner\` FOREIGN KEY (\`owner_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirements\` ADD CONSTRAINT \`FK_legal_req_team\` FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirements\` ADD CONSTRAINT \`FK_legal_req_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirement_sites\` ADD CONSTRAINT \`FK_legal_req_sites_req\` FOREIGN KEY (\`legal_requirement_id\`) REFERENCES \`legal_requirements\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirement_sites\` ADD CONSTRAINT \`FK_legal_req_sites_site\` FOREIGN KEY (\`site_id\`) REFERENCES \`sites\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirement_sites\` ADD CONSTRAINT \`FK_legal_req_sites_area\` FOREIGN KEY (\`site_area_id\`) REFERENCES \`site_areas\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirement_job_roles\` ADD CONSTRAINT \`FK_legal_req_job_roles_req\` FOREIGN KEY (\`legal_requirement_id\`) REFERENCES \`legal_requirements\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirement_job_roles\` ADD CONSTRAINT \`FK_legal_req_job_roles_role\` FOREIGN KEY (\`job_role_id\`) REFERENCES \`job_roles\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirement_links\` ADD CONSTRAINT \`FK_legal_req_links_req\` FOREIGN KEY (\`legal_requirement_id\`) REFERENCES \`legal_requirements\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirement_links\` ADD CONSTRAINT \`FK_legal_req_links_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`legal_requirement_links\` DROP FOREIGN KEY \`FK_legal_req_links_created_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirement_links\` DROP FOREIGN KEY \`FK_legal_req_links_req\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirement_job_roles\` DROP FOREIGN KEY \`FK_legal_req_job_roles_role\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirement_job_roles\` DROP FOREIGN KEY \`FK_legal_req_job_roles_req\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirement_sites\` DROP FOREIGN KEY \`FK_legal_req_sites_area\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirement_sites\` DROP FOREIGN KEY \`FK_legal_req_sites_site\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirement_sites\` DROP FOREIGN KEY \`FK_legal_req_sites_req\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirements\` DROP FOREIGN KEY \`FK_legal_req_created_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirements\` DROP FOREIGN KEY \`FK_legal_req_team\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirements\` DROP FOREIGN KEY \`FK_legal_req_owner\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirements\` DROP FOREIGN KEY \`FK_legal_req_topic\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_requirements\` DROP FOREIGN KEY \`FK_legal_req_instrument\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`legal_instruments\` DROP FOREIGN KEY \`FK_legal_instruments_created_by\``,
    );
    await queryRunner.query(`DROP TABLE \`legal_requirement_links\``);
    await queryRunner.query(`DROP TABLE \`legal_requirement_job_roles\``);
    await queryRunner.query(`DROP TABLE \`legal_requirement_sites\``);
    await queryRunner.query(`DROP TABLE \`legal_requirements\``);
    await queryRunner.query(`DROP TABLE \`legal_instruments\``);
    await queryRunner.query(`DROP TABLE \`legal_topics\``);
  }
}