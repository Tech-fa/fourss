import { MigrationInterface, QueryRunner } from 'typeorm';

export class NcSourceExtentParticipants1795000000301
  implements MigrationInterface
{
  name = 'NcSourceExtentParticipants1795000000301';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` ADD \`source\` enum('internal_audit','certification_body_audit','cor_audit','inspection','incident','worker_report','legal_evaluation','management_review','complaint','regulator_order','other') NOT NULL DEFAULT 'other'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` ADD \`source_record_type\` varchar(64) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` ADD \`source_record_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` ADD \`source_reference\` varchar(255) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` ADD \`legal_reference\` varchar(500) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` ADD \`site_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` ADD \`site_area_id\` varchar(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` ADD \`extent_status\` enum('not_assessed','none_found','exists_elsewhere','could_occur_elsewhere') NOT NULL DEFAULT 'not_assessed'`,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` ADD \`extent_description\` text NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` ADD \`closed_at\` bigint NULL`,
    );
    await queryRunner.query(
      `UPDATE \`non_conformities\` SET \`source\` = 'internal_audit' WHERE \`finding_id\` IS NOT NULL OR \`audit_id\` IS NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` ADD CONSTRAINT \`FK_nc_site\` FOREIGN KEY (\`site_id\`) REFERENCES \`sites\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` ADD CONSTRAINT \`FK_nc_site_area\` FOREIGN KEY (\`site_area_id\`) REFERENCES \`site_areas\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `CREATE TABLE \`nc_clauses\` (
        \`id\` varchar(36) NOT NULL,
        \`non_conformity_id\` varchar(36) NOT NULL,
        \`clause_id\` varchar(36) NOT NULL,
        \`created_by_id\` varchar(255) NULL,
        \`created_at\` bigint NOT NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`UQ_nc_clauses_nc_clause\` (\`non_conformity_id\`, \`clause_id\`)
      ) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_clauses\` ADD CONSTRAINT \`FK_nc_clauses_nc\` FOREIGN KEY (\`non_conformity_id\`) REFERENCES \`non_conformities\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_clauses\` ADD CONSTRAINT \`FK_nc_clauses_clause\` FOREIGN KEY (\`clause_id\`) REFERENCES \`clauses\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_clauses\` ADD CONSTRAINT \`FK_nc_clauses_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `CREATE TABLE \`nc_risk_assessment_reviews\` (
        \`id\` varchar(36) NOT NULL,
        \`non_conformity_id\` varchar(36) NOT NULL,
        \`risk_assessment_id\` varchar(36) NOT NULL,
        \`outcome\` enum('no_change','updated','risk_added') NOT NULL,
        \`note\` text NULL,
        \`reviewed_by_id\` varchar(255) NOT NULL,
        \`reviewed_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_risk_assessment_reviews\` ADD CONSTRAINT \`FK_nc_ra_reviews_nc\` FOREIGN KEY (\`non_conformity_id\`) REFERENCES \`non_conformities\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_risk_assessment_reviews\` ADD CONSTRAINT \`FK_nc_ra_reviews_ra\` FOREIGN KEY (\`risk_assessment_id\`) REFERENCES \`risk_assessments\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_risk_assessment_reviews\` ADD CONSTRAINT \`FK_nc_ra_reviews_user\` FOREIGN KEY (\`reviewed_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `CREATE TABLE \`nc_participants\` (
        \`id\` varchar(36) NOT NULL,
        \`non_conformity_id\` varchar(36) NOT NULL,
        \`context\` enum('investigation','root_cause_analysis') NOT NULL,
        \`investigation_id\` varchar(36) NULL,
        \`root_cause_analysis_id\` varchar(36) NULL,
        \`user_id\` varchar(255) NULL,
        \`external_name\` varchar(255) NULL,
        \`participant_role\` enum('worker','worker_representative','jhsc_member','supervisor','manager','other') NOT NULL,
        \`created_by_id\` varchar(255) NOT NULL,
        \`created_at\` bigint NOT NULL,
        \`deleted\` tinyint NOT NULL DEFAULT 0,
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_participants\` ADD CONSTRAINT \`FK_nc_participants_nc\` FOREIGN KEY (\`non_conformity_id\`) REFERENCES \`non_conformities\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_participants\` ADD CONSTRAINT \`FK_nc_participants_inv\` FOREIGN KEY (\`investigation_id\`) REFERENCES \`investigations\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_participants\` ADD CONSTRAINT \`FK_nc_participants_rca\` FOREIGN KEY (\`root_cause_analysis_id\`) REFERENCES \`root_cause_analyses\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_participants\` ADD CONSTRAINT \`FK_nc_participants_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_participants\` ADD CONSTRAINT \`FK_nc_participants_created_by\` FOREIGN KEY (\`created_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `ALTER TABLE \`investigations\` ADD \`no_worker_participation_reason\` text NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`investigations\` DROP COLUMN \`no_worker_participation_reason\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_participants\` DROP FOREIGN KEY \`FK_nc_participants_created_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_participants\` DROP FOREIGN KEY \`FK_nc_participants_user\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_participants\` DROP FOREIGN KEY \`FK_nc_participants_rca\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_participants\` DROP FOREIGN KEY \`FK_nc_participants_inv\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_participants\` DROP FOREIGN KEY \`FK_nc_participants_nc\``,
    );
    await queryRunner.query(`DROP TABLE \`nc_participants\``);
    await queryRunner.query(
      `ALTER TABLE \`nc_risk_assessment_reviews\` DROP FOREIGN KEY \`FK_nc_ra_reviews_user\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_risk_assessment_reviews\` DROP FOREIGN KEY \`FK_nc_ra_reviews_ra\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_risk_assessment_reviews\` DROP FOREIGN KEY \`FK_nc_ra_reviews_nc\``,
    );
    await queryRunner.query(`DROP TABLE \`nc_risk_assessment_reviews\``);
    await queryRunner.query(
      `ALTER TABLE \`nc_clauses\` DROP FOREIGN KEY \`FK_nc_clauses_created_by\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_clauses\` DROP FOREIGN KEY \`FK_nc_clauses_clause\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`nc_clauses\` DROP FOREIGN KEY \`FK_nc_clauses_nc\``,
    );
    await queryRunner.query(`DROP TABLE \`nc_clauses\``);
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` DROP FOREIGN KEY \`FK_nc_site_area\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` DROP FOREIGN KEY \`FK_nc_site\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` DROP COLUMN \`closed_at\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` DROP COLUMN \`extent_description\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` DROP COLUMN \`extent_status\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` DROP COLUMN \`site_area_id\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` DROP COLUMN \`site_id\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` DROP COLUMN \`legal_reference\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` DROP COLUMN \`source_reference\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` DROP COLUMN \`source_record_id\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` DROP COLUMN \`source_record_type\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`non_conformities\` DROP COLUMN \`source\``,
    );
  }
}