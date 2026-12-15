import { MigrationInterface, QueryRunner } from 'typeorm';

export class Contractors1795000000008 implements MigrationInterface {
  name = 'Contractors1795000000008';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`contractors\` (
        \`id\` varchar(36) NOT NULL,
        \`name\` varchar(255) NOT NULL,
        \`legal_name\` varchar(255) NULL,
        \`trade\` varchar(255) NULL,
        \`wsib_account_number\` varchar(32) NULL,
        \`wsib_clearance_number\` varchar(64) NULL,
        \`wsib_clearance_valid_from\` bigint NULL,
        \`wsib_clearance_expires_on\` bigint NULL,
        \`wsib_clearance_file_id\` varchar(36) NULL,
        \`insurer\` varchar(255) NULL,
        \`insurance_policy_number\` varchar(64) NULL,
        \`insurance_liability_amount\` decimal(14,2) NULL,
        \`insurance_expires_on\` bigint NULL,
        \`insurance_file_id\` varchar(36) NULL,
        \`cor_status\` enum('cor_certified', 'iso_45001_certified', 'other_equivalent', 'in_progress', 'none', 'unknown') NOT NULL DEFAULT 'unknown',
        \`cor_certificate_number\` varchar(64) NULL,
        \`cor_expires_on\` bigint NULL,
        \`cor_file_id\` varchar(36) NULL,
        \`prequalification_result\` enum('not_assessed', 'approved', 'approved_with_conditions', 'not_approved') NOT NULL DEFAULT 'not_assessed',
        \`prequalified_on\` bigint NULL,
        \`prequalification_notes\` text NULL,
        \`owner_id\` varchar(255) NOT NULL,
        \`status\` enum('active', 'inactive') NOT NULL DEFAULT 'active',
        \`created_by\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_contractors_name\` (\`name\`),
        CONSTRAINT \`FK_contractors_owner\` FOREIGN KEY (\`owner_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_contractors_created_by\` FOREIGN KEY (\`created_by\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION,
        CONSTRAINT \`FK_contractors_wsib_file\` FOREIGN KEY (\`wsib_clearance_file_id\`) REFERENCES \`files\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION,
        CONSTRAINT \`FK_contractors_insurance_file\` FOREIGN KEY (\`insurance_file_id\`) REFERENCES \`files\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION,
        CONSTRAINT \`FK_contractors_cor_file\` FOREIGN KEY (\`cor_file_id\`) REFERENCES \`files\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`contractor_contacts\` (
        \`id\` varchar(36) NOT NULL,
        \`contractor_id\` varchar(36) NOT NULL,
        \`name\` varchar(255) NOT NULL,
        \`role\` varchar(255) NULL,
        \`email\` varchar(255) NULL,
        \`phone\` varchar(64) NULL,
        \`is_primary\` tinyint NOT NULL DEFAULT 0,
        \`created_at\` bigint NOT NULL,
        \`updated_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_contractor_contacts_contractor\` (\`contractor_id\`),
        CONSTRAINT \`FK_contractor_contacts_contractor\` FOREIGN KEY (\`contractor_id\`) REFERENCES \`contractors\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE \`contractor_sites\` (
        \`id\` varchar(36) NOT NULL,
        \`contractor_id\` varchar(36) NOT NULL,
        \`site_id\` varchar(36) NOT NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`UQ_contractor_site\` (\`contractor_id\`, \`site_id\`),
        CONSTRAINT \`FK_contractor_sites_contractor\` FOREIGN KEY (\`contractor_id\`) REFERENCES \`contractors\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT \`FK_contractor_sites_site\` FOREIGN KEY (\`site_id\`) REFERENCES \`sites\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION
      ) ENGINE=InnoDB
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`contractor_sites\` DROP FOREIGN KEY \`FK_contractor_sites_site\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`contractor_sites\` DROP FOREIGN KEY \`FK_contractor_sites_contractor\``,
    );
    await queryRunner.query(`DROP TABLE \`contractor_sites\``);

    await queryRunner.query(
      `ALTER TABLE \`contractor_contacts\` DROP FOREIGN KEY \`FK_contractor_contacts_contractor\``,
    );
    await queryRunner.query(`DROP TABLE \`contractor_contacts\``);

    await queryRunner.query(
      `ALTER TABLE \`contractors\` DROP FOREIGN KEY \`FK_contractors_cor_file\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`contractors\` DROP FOREIGN KEY \`FK_contractors_insurance_file\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`contractors\` DROP FOREIGN KEY \`FK_contractors_wsib_file\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`contractors\` DROP FOREIGN KEY \`FK_contractors_created_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`contractors\` DROP FOREIGN KEY \`FK_contractors_owner\``,
    );
    await queryRunner.query(`DROP TABLE \`contractors\``);
  }
}