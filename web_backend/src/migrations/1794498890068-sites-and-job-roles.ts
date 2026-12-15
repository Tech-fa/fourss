import { MigrationInterface, QueryRunner } from 'typeorm';

export class SitesAndJobRoles1794498890068 implements MigrationInterface {
  name = 'SitesAndJobRoles1794498890068';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`sites\` (\`id\` varchar(36) NOT NULL, \`name\` varchar(255) NOT NULL, \`code\` varchar(32) NULL, \`type\` enum ('office', 'plant', 'warehouse', 'construction_project', 'telework', 'other') NOT NULL, \`address_line1\` varchar(255) NULL, \`address_line2\` varchar(255) NULL, \`city\` varchar(255) NULL, \`province\` varchar(64) NOT NULL DEFAULT 'ON', \`postal_code\` varchar(16) NULL, \`country\` char(2) NOT NULL DEFAULT 'CA', \`time_zone\` varchar(64) NOT NULL DEFAULT 'America/Toronto', \`active_from\` bigint NULL, \`active_to\` bigint NULL, \`owner_user_id\` varchar(255) NULL, \`is_main_office\` tinyint NOT NULL DEFAULT 0, \`created_by_id\` varchar(255) NULL, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`site_areas\` (\`id\` varchar(36) NOT NULL, \`site_id\` varchar(36) NOT NULL, \`name\` varchar(255) NOT NULL, \`description\` text NULL, \`active\` tinyint NOT NULL DEFAULT 1, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`job_roles\` (\`id\` varchar(36) NOT NULL, \`name\` varchar(255) NOT NULL, \`description\` text NULL, \`category\` enum ('manager_supervisor', 'worker') NOT NULL DEFAULT 'worker', \`active\` tinyint NOT NULL DEFAULT 1, \`created_at\` bigint NOT NULL, \`updated_at\` bigint NOT NULL, \`deleted\` tinyint NOT NULL DEFAULT 0, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `CREATE TABLE \`user_job_roles\` (\`id\` varchar(36) NOT NULL, \`user_id\` varchar(255) NOT NULL, \`job_role_id\` varchar(36) NOT NULL, \`created_at\` bigint NOT NULL, UNIQUE INDEX \`UQ_user_job_role\` (\`user_id\`, \`job_role_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` ADD \`primary_site_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` ADD \`manager_id\` varchar(255) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` ADD \`site_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` ADD \`site_area_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`sites\` ADD CONSTRAINT \`FK_sites_owner\` FOREIGN KEY (\`owner_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`sites\` ADD CONSTRAINT \`FK_sites_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`site_areas\` ADD CONSTRAINT \`FK_site_areas_site\` FOREIGN KEY (\`site_id\`) REFERENCES \`sites\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`user_job_roles\` ADD CONSTRAINT \`FK_user_job_roles_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`user_job_roles\` ADD CONSTRAINT \`FK_user_job_roles_role\` FOREIGN KEY (\`job_role_id\`) REFERENCES \`job_roles\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` ADD CONSTRAINT \`FK_users_primary_site\` FOREIGN KEY (\`primary_site_id\`) REFERENCES \`sites\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` ADD CONSTRAINT \`FK_users_manager\` FOREIGN KEY (\`manager_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` ADD CONSTRAINT \`FK_ra_site\` FOREIGN KEY (\`site_id\`) REFERENCES \`sites\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` ADD CONSTRAINT \`FK_ra_site_area\` FOREIGN KEY (\`site_area_id\`) REFERENCES \`site_areas\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` DROP FOREIGN KEY \`FK_ra_site_area\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` DROP FOREIGN KEY \`FK_ra_site\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` DROP FOREIGN KEY \`FK_users_manager\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` DROP FOREIGN KEY \`FK_users_primary_site\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`user_job_roles\` DROP FOREIGN KEY \`FK_user_job_roles_role\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`user_job_roles\` DROP FOREIGN KEY \`FK_user_job_roles_user\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`site_areas\` DROP FOREIGN KEY \`FK_site_areas_site\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`sites\` DROP FOREIGN KEY \`FK_sites_created_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`sites\` DROP FOREIGN KEY \`FK_sites_owner\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` DROP COLUMN \`site_area_id\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`risk_assessments\` DROP COLUMN \`site_id\``,
    );
    await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`manager_id\``);
    await queryRunner.query(
      `ALTER TABLE \`users\` DROP COLUMN \`primary_site_id\``,
    );
    await queryRunner.query(`DROP TABLE \`user_job_roles\``);
    await queryRunner.query(`DROP TABLE \`job_roles\``);
    await queryRunner.query(`DROP TABLE \`site_areas\``);
    await queryRunner.query(`DROP TABLE \`sites\``);
  }
}